import { useEffect, useMemo, useState } from 'react';
import {
  Calendar, ChevronLeft, ChevronRight, Loader2, Receipt, Printer,
  X, User, Phone, CreditCard, ShoppingCart, Package, FileText,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

export type SalesHistoryVariant = 'main' | 'mayorista';

interface Props {
  variant: SalesHistoryVariant;
}

interface SaleItem {
  product_name: string;
  quantity: number;
  unit: string;
}

interface SaleRow {
  id: string;
  created_at: string;
  seller: string;
  notes: string;
  client_name: string;
  client_cedula?: string;
  client_phone: string;
  items: SaleItem[];
}

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function startOfDay(d: Date) {
  const nd = new Date(d);
  nd.setHours(0, 0, 0, 0);
  return nd;
}

function endOfDay(d: Date) {
  const nd = new Date(d);
  nd.setHours(23, 59, 59, 999);
  return nd;
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function formatLongDate(d: Date): string {
  return d.toLocaleDateString('es-CO', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-CO', {
    hour: '2-digit', minute: '2-digit',
  });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('es-CO', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function buildTicket(sale: SaleRow, variant: SalesHistoryVariant): string {
  const w = 32;
  const center = (s: string) => s.padStart(Math.floor((w + s.length) / 2)).padEnd(w);
  const line = () => '-'.repeat(w);
  const L: string[] = [];
  const totalUnits = sale.items.reduce((s, i) => s + i.quantity, 0);

  L.push(center(variant === 'mayorista' ? 'NOTA MAYORISTA' : 'NOTA DE ENTREGA'));
  L.push(center('Agro Insumos Rangos'));
  L.push(line());
  L.push(`Fecha:  ${formatDateTime(sale.created_at)}`);
  L.push(`Recibo: ${sale.id.slice(0, 8).toUpperCase()}`);
  if (sale.seller) L.push(`Vendedor: ${sale.seller}`);
  if (sale.client_name) {
    L.push(line());
    L.push(`Cliente: ${sale.client_name}`);
    if (sale.client_cedula) L.push(`Cedula:  ${sale.client_cedula}`);
    if (sale.client_phone) L.push(`Celular: ${sale.client_phone}`);
  }
  L.push(line());
  L.push('PRODUCTOS');
  L.push(line());
  for (const it of sale.items) {
    const qty = `${it.quantity} ${it.unit}`;
    const name = it.product_name.slice(0, w - qty.length - 1);
    L.push(`${name.padEnd(w - qty.length - 1)} ${qty}`);
  }
  L.push(line());
  L.push(`Total productos: ${sale.items.length}`);
  L.push(`Total unidades:  ${totalUnits}`);
  if (sale.notes) {
    L.push(line());
    L.push(`Nota: ${sale.notes}`);
  }
  L.push(line());
  L.push(center('Gracias por su compra'));
  return L.join('\n');
}

function TicketModal({ sale, variant, onClose }: {
  sale: SaleRow;
  variant: SalesHistoryVariant;
  onClose: () => void;
}) {
  const content = buildTicket(sale, variant);

  const handlePrint = () => {
    const el = document.getElementById('print-ticket');
    if (el) el.innerText = content;
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-slate-600" />
            <span className="text-sm font-semibold text-slate-700">
              {variant === 'mayorista' ? 'Recibo mayorista' : 'Recibo de venta'}
            </span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto max-h-[65vh]">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-inner">
            <pre className="font-mono text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">{content}</pre>
          </div>
        </div>

        <div className="px-4 pb-6 pt-3 border-t border-slate-100 bg-slate-50 flex gap-3 safe-bottom">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-200 hover:bg-slate-300 transition"
          >
            Cerrar
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition flex items-center justify-center gap-2"
          >
            {variant === 'mayorista' ? <FileText className="w-4 h-4" /> : <Printer className="w-4 h-4" />}
            {variant === 'mayorista' ? 'Imprimir / PDF' : 'Imprimir'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SalesHistory({ variant }: Props) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const [selected, setSelected] = useState<Date>(today);
  const [monthCursor, setMonthCursor] = useState<Date>(startOfMonth(today));
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeDays, setActiveDays] = useState<Set<string>>(new Set());
  const [ticket, setTicket] = useState<SaleRow | null>(null);

  const salesTable = variant === 'main' ? 'sales' : 'mayorista_sales';
  const itemsRel = variant === 'main' ? 'sale_items' : 'mayorista_sale_items';

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const from = startOfDay(selected).toISOString();
      const to = endOfDay(selected).toISOString();
      const { data } = await supabase
        .from(salesTable)
        .select(`id, created_at, seller, notes, client_name, client_phone${variant === 'main' ? ', client_cedula' : ''}, ${itemsRel}(product_name, quantity, unit)`)
        .gte('created_at', from)
        .lte('created_at', to)
        .order('created_at', { ascending: false });
      if (cancelled) return;
      const rows: SaleRow[] = (data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id),
        created_at: String(r.created_at),
        seller: String(r.seller ?? ''),
        notes: String(r.notes ?? ''),
        client_name: String(r.client_name ?? ''),
        client_cedula: r.client_cedula ? String(r.client_cedula) : '',
        client_phone: String(r.client_phone ?? ''),
        items: (r[itemsRel] as SaleItem[] | undefined) ?? [],
      }));
      setSales(rows);
      setLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [selected, salesTable, itemsRel, variant]);

  useEffect(() => {
    let cancelled = false;
    const loadMonth = async () => {
      const from = new Date(monthCursor.getFullYear(), monthCursor.getMonth(), 1).toISOString();
      const to = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 0, 23, 59, 59, 999).toISOString();
      const { data } = await supabase
        .from(salesTable)
        .select('created_at')
        .gte('created_at', from)
        .lte('created_at', to);
      if (cancelled) return;
      const set = new Set<string>();
      (data ?? []).forEach((r: { created_at: string }) => set.add(toYmd(new Date(r.created_at))));
      setActiveDays(set);
    };
    loadMonth();
    return () => { cancelled = true; };
  }, [monthCursor, salesTable]);

  const monthDays = useMemo(() => {
    const first = startOfMonth(monthCursor);
    const year = first.getFullYear();
    const month = first.getMonth();
    const lastDay = new Date(year, month + 1, 0).getDate();
    const startWeekday = (first.getDay() + 6) % 7; // lunes=0
    const cells: (Date | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= lastDay; d++) cells.push(new Date(year, month, d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [monthCursor]);

  const totalUnits = sales.reduce((s, r) => s + r.items.reduce((ss, it) => ss + it.quantity, 0), 0);
  const totalProducts = sales.reduce((s, r) => s + r.items.length, 0);

  const monthLabel = monthCursor.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
  const isToday = toYmd(selected) === toYmd(today);

  return (
    <div className="space-y-4">
      {/* Calendar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
          <button
            onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200 transition"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 text-slate-700">
            <Calendar className="w-4 h-4 text-sky-600" />
            <span className="text-sm font-semibold capitalize">{monthLabel}</span>
          </div>
          <button
            onClick={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-200 transition"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 text-[10px] font-semibold text-slate-400 uppercase tracking-wide px-2 pt-2">
          {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'].map((d) => (
            <div key={d} className="py-1 text-center">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 p-2">
          {monthDays.map((d, i) => {
            if (!d) return <div key={i} />;
            const ymd = toYmd(d);
            const isSelected = ymd === toYmd(selected);
            const isTodayCell = ymd === toYmd(today);
            const hasSales = activeDays.has(ymd);
            const isFuture = d > today;
            return (
              <button
                key={i}
                disabled={isFuture}
                onClick={() => setSelected(d)}
                className={`aspect-square relative rounded-lg text-sm font-medium transition flex items-center justify-center
                  ${isSelected
                    ? 'bg-sky-600 text-white shadow-md'
                    : isTodayCell
                      ? 'bg-sky-50 text-sky-700 border border-sky-300'
                      : isFuture
                        ? 'text-slate-300 cursor-not-allowed'
                        : hasSales
                          ? 'text-slate-800 hover:bg-sky-50'
                          : 'text-slate-400 hover:bg-slate-50'}`}
              >
                {d.getDate()}
                {hasSales && !isSelected && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-emerald-500" />
                )}
              </button>
            );
          })}
        </div>

        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <p className="text-xs text-slate-500 capitalize">{formatLongDate(selected)}</p>
          {!isToday && (
            <button
              onClick={() => { setSelected(today); setMonthCursor(startOfMonth(today)); }}
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 transition"
            >
              Hoy
            </button>
          )}
        </div>
      </div>

      {/* Sales list */}
      {loading ? (
        <div className="flex items-center justify-center py-10 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Cargando ventas...</span>
        </div>
      ) : sales.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-2 bg-white rounded-2xl border border-slate-100">
          <Package className="w-10 h-10 opacity-30" />
          <p className="text-sm font-medium">Sin ventas este día</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sales.map((s) => {
            const units = s.items.reduce((a, b) => a + b.quantity, 0);
            return (
              <div key={s.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-bold text-slate-700 shrink-0">{formatTime(s.created_at)}</span>
                    {s.seller && (
                      <span className="text-[11px] font-semibold bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full shrink-0">
                        {s.seller}
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-slate-400 shrink-0">
                      #{s.id.slice(0, 6).toUpperCase()}
                    </span>
                  </div>
                  <button
                    onClick={() => setTicket(s)}
                    className="shrink-0 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-lg transition flex items-center gap-1"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Ver recibo
                  </button>
                </div>

                {s.client_name && (
                  <div className="flex items-center flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-600 mb-2">
                    <span className="flex items-center gap-1 font-medium">
                      <User className="w-3 h-3 text-slate-400" />{s.client_name}
                    </span>
                    {s.client_cedula && (
                      <span className="flex items-center gap-1 text-slate-500">
                        <CreditCard className="w-3 h-3 text-slate-400" />{s.client_cedula}
                      </span>
                    )}
                    {s.client_phone && (
                      <span className="flex items-center gap-1 text-slate-500">
                        <Phone className="w-3 h-3 text-slate-400" />{s.client_phone}
                      </span>
                    )}
                  </div>
                )}

                <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg overflow-hidden">
                  {s.items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between px-3 py-1.5 text-sm">
                      <span className="text-slate-700 truncate mr-2">{it.product_name}</span>
                      <span className="text-slate-500 font-medium shrink-0">{it.quantity} {it.unit}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 mt-2">
                  <span className="flex items-center gap-1">
                    <ShoppingCart className="w-3 h-3" />
                    {s.items.length} producto{s.items.length !== 1 ? 's' : ''} · {units} unidades
                  </span>
                  {s.notes && <span className="italic truncate max-w-[50%]">{s.notes}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Daily total footer */}
      <div className="bg-gradient-to-r from-sky-600 to-emerald-600 text-white rounded-2xl p-4 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-white/80 uppercase tracking-wide font-semibold">Total del día</p>
            <p className="text-sm text-white/90 capitalize">{formatLongDate(selected)}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold">{totalUnits}</p>
            <p className="text-xs text-white/90">unidades vendidas</p>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-white/20 grid grid-cols-2 gap-2 text-sm">
          <div>
            <p className="text-white/80 text-xs">Ventas</p>
            <p className="font-bold text-lg">{sales.length}</p>
          </div>
          <div>
            <p className="text-white/80 text-xs">Productos</p>
            <p className="font-bold text-lg">{totalProducts}</p>
          </div>
        </div>
      </div>

      <div id="print-ticket" aria-hidden="true" />

      {ticket && <TicketModal sale={ticket} variant={variant} onClose={() => setTicket(null)} />}
    </div>
  );
}
