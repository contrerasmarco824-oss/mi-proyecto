import { useState, useEffect, useCallback } from 'react';
import { BarChart2, TrendingUp, TrendingDown, ChevronLeft, ChevronRight, Loader2, Package } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ProductStat {
  product_id: string;
  product_name: string;
  unit: string;
  total: number;
}

type ChartMode = 'out' | 'in';

function getMonthRange(year: number, month: number) {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export function GraficaTab() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [mode, setMode] = useState<ChartMode>('out');
  const [data, setData] = useState<ProductStat[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    const { start, end } = getMonthRange(year, month);

    const { data: rows, error } = await supabase
      .from('movements')
      .select('product_id, quantity, type, products(name, unit)')
      .eq('type', mode)
      .gte('created_at', start)
      .lt('created_at', end);

    if (error || !rows) { setData([]); setLoading(false); return; }

    const map = new Map<string, ProductStat>();
    for (const row of rows) {
      const prod = row.products as { name: string; unit: string } | null;
      if (!prod) continue;
      const existing = map.get(row.product_id);
      if (existing) {
        existing.total += row.quantity;
      } else {
        map.set(row.product_id, {
          product_id: row.product_id,
          product_name: prod.name,
          unit: prod.unit,
          total: row.quantity,
        });
      }
    }

    const sorted = Array.from(map.values()).sort((a, b) => b.total - a.total).slice(0, 15);
    setData(sorted);
    setLoading(false);
  }, [year, month, mode]);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  const prevMonth = () => {
    if (month === 0) { setYear((y) => y - 1); setMonth(11); }
    else setMonth((m) => m - 1);
  };

  const nextMonth = () => {
    const nextY = month === 11 ? year + 1 : year;
    const nextM = month === 11 ? 0 : month + 1;
    if (nextY > now.getFullYear() || (nextY === now.getFullYear() && nextM > now.getMonth())) return;
    setYear(nextY);
    setMonth(nextM);
  };

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
  const maxTotal = data.length > 0 ? data[0].total : 1;

  const barColor = mode === 'out'
    ? { bar: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', active: 'bg-emerald-600 text-white', badge: 'bg-emerald-100 text-emerald-700' }
    : { bar: 'bg-sky-500', text: 'text-sky-700', bg: 'bg-sky-50', border: 'border-sky-200', active: 'bg-sky-600 text-white', badge: 'bg-sky-100 text-sky-700' };

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <img src="/logo.jpeg" alt="Logo" className="w-12 h-12 rounded-xl object-cover shadow" />
        <div>
          <h2 className="font-bold text-slate-800 text-base leading-tight">Gráfica de Ventas</h2>
          <p className="text-slate-400 text-xs">Agro Insumos Rangos</p>
        </div>
      </div>

      {/* Mode toggle */}
      <div className="flex bg-white rounded-xl border border-slate-200 p-1 shadow-sm gap-1">
        <button
          onClick={() => setMode('out')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition ${
            mode === 'out' ? barColor.active : 'text-slate-500 hover:bg-slate-50'
          }`}
        >
          <TrendingDown className="w-4 h-4" />
          Más vendidos
        </button>
        <button
          onClick={() => setMode('in')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition ${
            mode === 'in' ? 'bg-sky-600 text-white' : 'text-slate-500 hover:bg-slate-50'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Más entradas
        </button>
      </div>

      {/* Month selector */}
      <div className="flex items-center justify-between bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-sm">
        <button
          onClick={prevMonth}
          className="w-9 h-9 rounded-full hover:bg-slate-100 active:bg-slate-200 flex items-center justify-center transition"
        >
          <ChevronLeft className="w-5 h-5 text-slate-600" />
        </button>
        <div className="text-center">
          <p className="font-bold text-slate-800 text-base">{MONTH_NAMES[month]}</p>
          <p className="text-xs text-slate-400">{year}</p>
        </div>
        <button
          onClick={nextMonth}
          disabled={isCurrentMonth}
          className="w-9 h-9 rounded-full hover:bg-slate-100 active:bg-slate-200 flex items-center justify-center transition disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-5 h-5 text-slate-600" />
        </button>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className={`px-4 py-3 border-b ${barColor.border} ${barColor.bg} flex items-center gap-2`}>
          <BarChart2 className={`w-4 h-4 ${barColor.text}`} />
          <span className={`text-sm font-semibold ${barColor.text}`}>
            {mode === 'out' ? 'Productos más vendidos' : 'Productos con más entradas'} — {MONTH_NAMES[month]} {year}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 gap-2 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Cargando datos...</span>
          </div>
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-300">
            <Package className="w-12 h-12 opacity-40" />
            <p className="text-sm font-medium text-slate-400">Sin movimientos en este período</p>
            <p className="text-xs text-slate-300 text-center px-6">
              No se registraron {mode === 'out' ? 'ventas' : 'entradas'} en {MONTH_NAMES[month]} {year}
            </p>
          </div>
        ) : (
          <div className="px-4 py-4 space-y-3">
            {data.map((item, idx) => {
              const pct = Math.round((item.total / maxTotal) * 100);
              return (
                <div key={item.product_id} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-400 w-5 text-right shrink-0">{idx + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium text-slate-800 truncate pr-2">{item.product_name}</p>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${barColor.badge}`}>
                        {item.total} {item.unit}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${barColor.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {data.length > 0 && (
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50">
            <p className="text-xs text-slate-400 text-center">
              Total registros: <span className="font-semibold text-slate-600">
                {data.reduce((s, d) => s + d.total, 0)} {data[0]?.unit ?? 'unidades'}
              </span> en {data.length} producto{data.length !== 1 ? 's' : ''}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
