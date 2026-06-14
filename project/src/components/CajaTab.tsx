import { useState, useRef, useEffect } from 'react';
import {
  Search, X, Plus, Minus, ShoppingCart, CheckCircle, Trash2,
  ChevronDown, ChevronUp, Loader2, Receipt, Package, Printer,
  User, CreditCard, Phone
} from 'lucide-react';
import { Product, Client } from '../types';
import { CartItem, useSales } from '../hooks/useSales';

interface CajaTabProps {
  products: Product[];
  onSaleConfirmed: () => void;
  client?: Client | null;
  seller: string;
}

interface TicketData {
  client: Client | null | undefined;
  cart: CartItem[];
  notes: string;
  date: string;
}

function buildTicketLines(data: TicketData): string {
  const { client, cart, notes, date } = data;
  const totalUnits = cart.reduce((s, i) => s + i.quantity, 0);
  const w = 32;
  const center = (s: string) => s.padStart(Math.floor((w + s.length) / 2)).padEnd(w);
  const line = () => '-'.repeat(w);
  const lines: string[] = [];

  lines.push(center('NOTA DE ENTREGA'));
  lines.push(center('Ticket de despacho'));
  lines.push(line());
  lines.push(`Fecha: ${date}`);
  if (client) {
    lines.push(line());
    lines.push(`Cliente: ${client.name}`);
    lines.push(`Cedula:  ${client.cedula}`);
    if (client.phone) lines.push(`Celular: ${client.phone}`);
  }
  lines.push(line());
  lines.push('PRODUCTOS');
  lines.push(line());
  for (const item of cart) {
    const qty = `${item.quantity} ${item.unit}`;
    const name = item.product.name.slice(0, w - qty.length - 1);
    lines.push(`${name.padEnd(w - qty.length - 1)} ${qty}`);
  }
  lines.push(line());
  lines.push(`Total unidades: ${totalUnits}`);
  if (notes) lines.push(`Nota: ${notes}`);
  lines.push(line());
  lines.push(center('Gracias por su compra'));
  return lines.join('\n');
}

function TicketModal({ data, onClose }: { data: TicketData; onClose: () => void }) {
  const content = buildTicketLines(data);

  const handlePrint = () => {
    const el = document.getElementById('print-ticket');
    if (el) el.innerText = content;
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-sm bg-white rounded-t-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-slate-600" />
            <span className="text-sm font-semibold text-slate-700">Vista previa del ticket</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto max-h-[60vh]">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-inner">
            <pre className="font-mono text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">{content}</pre>
          </div>
        </div>

        <div className="px-4 pb-6 pt-3 border-t border-slate-100 bg-slate-50 flex gap-3">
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
            <Printer className="w-4 h-4" />
            Imprimir
          </button>
        </div>
      </div>
    </div>
  );
}

export function CajaTab({ products, onSaleConfirmed, client, seller }: CajaTabProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [notes, setNotes] = useState('');
  const [success, setSuccess] = useState(false);
  const [ticketData, setTicketData] = useState<TicketData | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { todaySales, loading: salesLoading, fetchTodaySales, confirmSale } = useSales();

  useEffect(() => { fetchTodaySales(); }, [fetchTodaySales]);

  const searchProducts = (q: string) => {
    setQuery(q);
    setErrorMsg('');
    if (!q.trim()) { setSuggestions([]); return; }
    const lq = q.toLowerCase();
    const results = products.filter(
      (p) => (p.barcode && p.barcode.includes(q.trim())) || p.name.toLowerCase().includes(lq)
    ).slice(0, 6);
    setSuggestions(results);
  };

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) return prev.map((i) => i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { product, quantity: 1 }];
    });
    setQuery('');
    setSuggestions([]);
    inputRef.current?.focus();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const exact = products.find((p) => p.barcode === query.trim());
    if (exact) { addToCart(exact); return; }
    if (suggestions.length === 1) { addToCart(suggestions[0]); return; }
    if (suggestions.length === 0) setErrorMsg(`No se encontró "${query}"`);
    inputRef.current?.focus();
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev.map((i) => i.product.id === productId ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i)
        .filter((i) => i.quantity > 0)
    );
  };

  const removeItem = (productId: string) => setCart((prev) => prev.filter((i) => i.product.id !== productId));

  const clearCart = () => { setCart([]); setNotes(''); setErrorMsg(''); };

  const handleConfirm = async () => {
    if (cart.length === 0) return;
    // Non-admin restando sin cliente: nota obligatoria
    if (!client && seller !== 'Marco' && !notes.trim()) {
      setErrorMsg('Debes agregar una nota indicando el motivo de la venta directa.');
      return;
    }
    setConfirming(true);
    setErrorMsg('');
    const savedCart = [...cart];
    const savedNotes = notes;
    const { error } = await confirmSale(
      cart,
      notes,
      seller,
      client ? { name: client.name, cedula: client.cedula, phone: client.phone ?? '' } : null,
    );
    setConfirming(false);
    if (error) {
      setErrorMsg(error);
    } else {
      clearCart();
      if (successTimer.current) clearTimeout(successTimer.current);
      setSuccess(true);
      successTimer.current = setTimeout(() => setSuccess(false), 10000);
      setTicketData({
        client,
        cart: savedCart,
        notes: savedNotes,
        date: new Date().toLocaleString('es-CO', {
          day: '2-digit', month: '2-digit', year: 'numeric',
          hour: '2-digit', minute: '2-digit',
        }),
      });
      onSaleConfirmed();
    }
  };

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);
  const todayCount = todaySales.length;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <div className="flex items-center gap-3">
          <img src="/logo.jpeg" alt="Logo" className="w-12 h-12 rounded-xl object-cover shadow" />
          <div>
            <h2 className="font-bold text-slate-800 text-base leading-tight">Restar Stock</h2>
            <p className="text-slate-400 text-xs">Agro Insumos Rangos</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Ventas hoy</p>
          <p className="text-2xl font-bold text-emerald-600">{todayCount}</p>
        </div>
      </div>

      {/* Client badge */}
      {client && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-sky-600 flex items-center justify-center shrink-0">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">{client.name}</p>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <CreditCard className="w-3 h-3" />{client.cedula}
              </span>
              {client.phone && (
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Phone className="w-3 h-3" />{client.phone}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Success banner with print */}
      {success && ticketData && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3 space-y-2">
          <div className="flex items-center gap-2 text-emerald-700 text-sm font-medium">
            <CheckCircle className="w-5 h-5 shrink-0" />
            Venta registrada y stock descontado correctamente.
          </div>
          <button
            onClick={() => setTicketData({ ...ticketData })}
            className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
          >
            <Printer className="w-4 h-4" />
            Ver e imprimir ticket (58mm)
          </button>
        </div>
      )}

      {/* Search */}
      <form onSubmit={handleSearchSubmit} className="relative">
        <div className={`flex items-center gap-2 bg-white rounded-xl border-2 px-3 py-2.5 transition-colors ${
          errorMsg ? 'border-red-400' : 'border-slate-200 focus-within:border-sky-400'
        }`}>
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => searchProducts(e.target.value)}
            placeholder="Código o nombre del producto..."
            className="flex-1 outline-none text-sm bg-transparent placeholder-slate-400"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          {query && (
            <button type="button" onClick={() => { setQuery(''); setSuggestions([]); setErrorMsg(''); inputRef.current?.focus(); }} className="text-slate-400 hover:text-slate-600 transition">
              <X className="w-4 h-4" />
            </button>
          )}
          <button type="submit" className="px-3 py-1 bg-sky-600 text-white text-xs font-semibold rounded-lg hover:bg-sky-700 active:bg-sky-800 transition">
            Agregar
          </button>
        </div>

        {suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
            {suggestions.map((p) => (
              <button key={p.id} type="button" onClick={() => addToCart(p)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-sky-50 active:bg-sky-100 transition text-left border-b border-slate-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-slate-800">{p.name}</p>
                  {p.barcode && <p className="text-xs text-slate-400 font-mono">{p.barcode}</p>}
                </div>
                <span className={`text-sm font-semibold shrink-0 ml-3 ${p.quantity <= 0 ? 'text-red-500' : p.quantity <= (p.min_quantity || 0) ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {p.quantity} {p.unit}
                </span>
              </button>
            ))}
          </div>
        )}

        {errorMsg && <p className="mt-1.5 text-xs text-red-500 pl-1">{errorMsg}</p>}
      </form>

      {/* Cart */}
      {cart.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-slate-300 gap-3">
          <ShoppingCart className="w-14 h-14" />
          <p className="text-sm font-medium text-slate-400">El carrito está vacío</p>
          <p className="text-xs text-slate-300 text-center">Busca un producto por nombre o código y agrégalo aquí</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-sky-600" />
              <span className="text-sm font-semibold text-slate-700">
                {cart.length} producto{cart.length !== 1 ? 's' : ''} · {totalItems} unidad{totalItems !== 1 ? 'es' : ''}
              </span>
            </div>
            <button onClick={clearCart} className="text-xs text-red-400 hover:text-red-600 transition flex items-center gap-1">
              <Trash2 className="w-3.5 h-3.5" />Limpiar
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {cart.map((item) => {
              const overStock = item.quantity > item.product.quantity;
              return (
                <div key={item.product.id} className={`flex items-center gap-3 px-4 py-3 ${overStock ? 'bg-red-50' : ''}`}>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{item.product.name}</p>
                    <p className={`text-xs ${overStock ? 'text-red-500 font-semibold' : 'text-slate-400'}`}>
                      Stock: {item.product.quantity} {item.product.unit}{overStock && ' — excede stock!'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => updateQty(item.product.id, -1)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 flex items-center justify-center transition">
                      <Minus className="w-3.5 h-3.5 text-slate-600" />
                    </button>
                    <span className={`w-8 text-center text-sm font-bold ${overStock ? 'text-red-600' : 'text-slate-800'}`}>{item.quantity}</span>
                    <button onClick={() => updateQty(item.product.id, 1)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 flex items-center justify-center transition">
                      <Plus className="w-3.5 h-3.5 text-slate-600" />
                    </button>
                    <button onClick={() => removeItem(item.product.id)} className="w-8 h-8 rounded-full hover:bg-red-100 flex items-center justify-center transition ml-1">
                      <X className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 space-y-3">
            {!client && seller !== 'Marco' && (
              <p className="text-xs text-amber-600 font-medium flex items-center gap-1">
                <span className="text-amber-500">*</span>
                Nota obligatoria: indica el motivo de venta directa sin cliente
              </p>
            )}
            <input
              type="text"
              value={notes}
              onChange={(e) => { setNotes(e.target.value); setErrorMsg(''); }}
              placeholder={!client && seller !== 'Marco' ? 'Motivo de venta directa (obligatorio)...' : 'Nota opcional (pedido, observación...)'}
              className={`w-full text-sm bg-white border rounded-lg px-3 py-2 outline-none transition placeholder-slate-400 ${
                !client && seller !== 'Marco' && !notes.trim()
                  ? 'border-amber-300 focus:border-amber-500'
                  : 'border-slate-200 focus:border-sky-400'
              }`}
            />
            <button
              onClick={handleConfirm}
              disabled={confirming || cart.some((i) => i.quantity > i.product.quantity)}
              className="w-full py-3 rounded-xl font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 shadow-sm"
            >
              {confirming ? (
                <><Loader2 className="w-4 h-4 animate-spin" />Registrando venta...</>
              ) : (
                <><CheckCircle className="w-5 h-5" />Confirmar · {totalItems} unidad{totalItems !== 1 ? 'es' : ''}</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Ticket modal */}
      {ticketData && (
        <TicketModal data={ticketData} onClose={() => setTicketData(null)} />
      )}

      {/* Hidden element used only during printing */}
      <div id="print-ticket" aria-hidden="true" />

      {/* Today's sales history */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <button onClick={() => setShowHistory((v) => !v)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-slate-500" />
            <span className="text-sm font-semibold text-slate-700">Ventas del día ({todayCount})</span>
          </div>
          {showHistory ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {showHistory && (
          <div className="border-t border-slate-100">
            {salesLoading ? (
              <div className="flex items-center justify-center py-8 text-slate-400 gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /><span className="text-sm">Cargando...</span>
              </div>
            ) : todaySales.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400 gap-2">
                <Package className="w-8 h-8 opacity-30" />
                <p className="text-sm">Sin ventas registradas hoy</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {todaySales.map((sale) => {
                  const time = new Date(sale.created_at).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
                  return (
                    <div key={sale.id} className="px-4 py-3">
                      <div className="flex items-center justify-between mb-1 gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-semibold text-slate-500 shrink-0">{time}</span>
                          {sale.seller && (
                            <span className="text-xs font-semibold bg-sky-100 text-sky-700 px-1.5 py-0.5 rounded-full shrink-0">
                              {sale.seller}
                            </span>
                          )}
                        </div>
                        {sale.notes && <span className="text-xs text-slate-400 italic truncate max-w-[120px]">{sale.notes}</span>}
                      </div>
                      {sale.sale_items && sale.sale_items.length > 0 ? (
                        <div className="space-y-0.5">
                          {sale.sale_items.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between text-sm">
                              <span className="text-slate-700 truncate mr-2">{item.product_name}</span>
                              <span className="text-slate-500 shrink-0 font-medium">{item.quantity} {item.unit}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-500">{sale.sale_items?.reduce((s, i) => s + i.quantity, 0) ?? 0} unidades</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
