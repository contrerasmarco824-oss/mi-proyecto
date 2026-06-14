import { useEffect, useState } from 'react';
import { DollarSign, Euro, ChevronUp, ChevronDown, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Rate {
  rate_date: string;
  usd: number;
  eur: number;
  fetched_at: string;
}

function todayYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatBs(n: number): string {
  if (!n) return '—';
  return n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function ExchangeRatesBar() {
  const [rate, setRate] = useState<Rate | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchLatest = async (): Promise<Rate | null> => {
    const { data } = await supabase
      .from('exchange_rates')
      .select('rate_date, usd, eur, fetched_at')
      .order('rate_date', { ascending: false })
      .limit(1)
      .maybeSingle();
    return data as Rate | null;
  };

  const refreshFromSource = async () => {
    setLoading(true);
    try {
      await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fetch-bcv-rates`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: '{}',
      });
      const r = await fetchLatest();
      if (r) setRate(r);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const r = await fetchLatest();
      if (cancelled) return;
      setRate(r);
      if (!r || r.rate_date !== todayYmd()) {
        await refreshFromSource();
      }
    })();

    const interval = setInterval(async () => {
      const r = await fetchLatest();
      if (!r) return;
      setRate(r);
      if (r.rate_date !== todayYmd()) refreshFromSource();
    }, 60 * 60 * 1000);

    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  const dateLabel = rate
    ? new Date(rate.rate_date + 'T00:00:00').toLocaleDateString('es-VE', {
        day: '2-digit', month: 'short',
      })
    : '';

  return (
    <div
      className="fixed right-3 z-40 select-none safe-right"
      style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
    >
      {open ? (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl shadow-slate-900/20 w-60 overflow-hidden animate-[fadeIn_0.15s_ease-out]">
          <div className="flex items-center justify-between px-3 py-2 bg-gradient-to-r from-sky-600 to-emerald-600 text-white">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-bold opacity-90">Tasas BCV</p>
              <p className="text-[11px] opacity-90">{dateLabel || 'Sin datos'}</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={refreshFromSource}
                className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center transition"
                aria-label="Actualizar"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setOpen(false)}
                className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center transition"
                aria-label="Minimizar"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="p-3 space-y-2">
            <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-700" />
                </div>
                <span className="text-xs font-semibold text-slate-600">USD</span>
              </div>
              <span className="text-sm font-bold text-slate-800 tabular-nums">Bs {formatBs(rate?.usd ?? 0)}</span>
            </div>
            <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-sky-100 flex items-center justify-center">
                  <Euro className="w-3.5 h-3.5 text-sky-700" />
                </div>
                <span className="text-xs font-semibold text-slate-600">EUR</span>
              </div>
              <span className="text-sm font-bold text-slate-800 tabular-nums">Bs {formatBs(rate?.eur ?? 0)}</span>
            </div>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="bg-white border border-slate-200 rounded-full shadow-lg shadow-slate-900/10 px-3 py-1.5 flex items-center gap-2 hover:shadow-xl transition-all hover:scale-105 active:scale-95"
          aria-label="Ver tasas BCV"
        >
          <div className="flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-xs font-bold text-slate-700 tabular-nums">
              {rate ? formatBs(rate.usd) : '—'}
            </span>
          </div>
          <div className="w-px h-3 bg-slate-200" />
          <div className="flex items-center gap-1">
            <Euro className="w-3.5 h-3.5 text-sky-600" />
            <span className="text-xs font-bold text-slate-700 tabular-nums">
              {rate ? formatBs(rate.eur) : '—'}
            </span>
          </div>
          <ChevronUp className="w-3 h-3 text-slate-400" />
        </button>
      )}
    </div>
  );
}
