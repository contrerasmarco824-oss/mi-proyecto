import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return json(401, { error: "No autorizado" });

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    );
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json(401, { error: "Sesión inválida" });

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );
    const { data: roleRow } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (!roleRow || roleRow.role !== "admin") {
      return json(403, { error: "Solo administradores" });
    }

    const body = await req.json().catch(() => ({}));
    const action = body.action as string;

    if (action === "list") {
      const { data, error } = await admin
        .from("app_users")
        .select("id, username, email, password, role, created_at")
        .order("role", { ascending: true });
      if (error) return json(500, { error: error.message });
      return json(200, { users: data });
    }

    if (action === "create") {
      const { username, email, password, role } = body;
      if (!username || !email || !password || !role) {
        return json(400, { error: "Faltan campos" });
      }
      if (role !== "admin" && role !== "caja") {
        return json(400, { error: "Rol inválido" });
      }
      if (String(password).length < 6) {
        return json(400, { error: "La clave debe tener al menos 6 caracteres" });
      }
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: String(email).trim().toLowerCase(),
        password,
        email_confirm: true,
      });
      if (createErr || !created.user) {
        return json(400, { error: `Auth: ${createErr?.message ?? "Error creando usuario"}` });
      }

      const newId = created.user.id;
      const { error: roleErr } = await admin.from("user_roles").insert({ user_id: newId, role });
      if (roleErr) return json(500, { error: roleErr.message });

      const { error: appErr } = await admin.from("app_users").insert({
        id: newId, username, email, password, role,
      });
      if (appErr) return json(500, { error: appErr.message });

      return json(200, { ok: true, id: newId });
    }

    if (action === "update") {
      const { id, username, password, role } = body;
      if (!id) return json(400, { error: "id requerido" });

      if (password) {
        const { error: pwErr } = await admin.auth.admin.updateUserById(id, { password });
        if (pwErr) return json(400, { error: pwErr.message });
      }
      if (role) {
        if (role !== "admin" && role !== "caja") return json(400, { error: "Rol inválido" });
        await admin.from("user_roles").upsert({ user_id: id, role }, { onConflict: "user_id" });
      }
      const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (username) update.username = username;
      if (password) update.password = password;
      if (role) update.role = role;
      const { error: upErr } = await admin.from("app_users").update(update).eq("id", id);
      if (upErr) return json(500, { error: upErr.message });

      return json(200, { ok: true });
    }

    if (action === "delete") {
      const { id } = body;
      if (!id) return json(400, { error: "id requerido" });
      if (id === userData.user.id) return json(400, { error: "No puedes eliminar tu propia cuenta" });

      const { error: delErr } = await admin.auth.admin.deleteUser(id);
      if (delErr) return json(400, { error: delErr.message });
      return json(200, { ok: true });
    }

    return json(400, { error: "Acción inválida" });
  } catch (e) {
    return json(500, { error: e instanceof Error ? e.message : "Error interno" });
  }
});
