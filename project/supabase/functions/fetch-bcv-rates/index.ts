import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

async function fetchRate(path: string): Promise<{ value: number; date: string }> {
  const res = await fetch(`https://ve.dolarapi.com/v1/${path}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`${path} fetch failed: ${res.status}`);
  const data = await res.json();
  const value = Number(data.promedio ?? data.venta ?? data.compra ?? 0);
  const date = String(data.fechaActualizacion ?? "");
  return { value: Number.isFinite(value) ? value : 0, date };
}

function toIsoDate(s: string): string {
  const d = s ? new Date(s) : new Date();
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const [usdR, eurR] = await Promise.all([
      fetchRate("dolares/oficial"),
      fetchRate("euros/oficial"),
    ]);

    const rate_date = toIsoDate(usdR.date || eurR.date);
    const usd = usdR.value;
    const eur = eurR.value;

    if (usd === 0 && eur === 0) {
      return new Response(
        JSON.stringify({ error: "No se pudieron obtener las tasas" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data, error } = await supabase
      .from("exchange_rates")
      .upsert(
        {
          rate_date,
          usd,
          eur,
          cny: 0,
          try_rate: 0,
          rub: 0,
          source: "bcv",
          fetched_at: new Date().toISOString(),
        },
        { onConflict: "rate_date" },
      )
      .select()
      .maybeSingle();

    if (error) {
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ ok: true, rate: data }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : String(e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
