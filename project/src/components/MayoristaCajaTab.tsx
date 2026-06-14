import { useState, useRef, useEffect } from 'react';
import {
  Search, X, Plus, Minus, ShoppingCart, CheckCircle, Trash2,
  ChevronDown, ChevronUp, Loader2, Package, FileText,
  User, Phone,
} from 'lucide-react';
import { Product, MayoristaClient } from '../types';
import { MayoristaCartItem, useMayoristaSales } from '../hooks/useMayoristaSales';

interface Props {
  products: Product[];
  onSaleConfirmed: () => void;
  client: MayoristaClient | null;
  seller: string;
}

interface InvoiceData {
  client: MayoristaClient | null;
  cart: MayoristaCartItem[];
  notes: string;
  seller: string;
  date: string;
  invoiceId: string;
}

function buildInvoiceHTML(data: InvoiceData): string {
  const { client, cart, notes, seller, date, invoiceId } = data;
  const totalUnits = cart.reduce((s, i) => s + i.quantity, 0);

  const rows = cart.map((item, idx) => `
    <tr>
      <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;font-size:13px;">${idx + 1}</td>
      <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;font-size:13px;">${escapeHtml(item.product.name)}</td>
      <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;font-size:13px;text-align:center;">${item.quantity}</td>
      <td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;font-size:13px;text-align:center;">${escapeHtml(item.product.unit)}</td>
    </tr>
  `).join('');

  return `<!doctype html>
<html lang="es"><head>
<meta charset="utf-8"/>
<title>Despacho Mayorista ${invoiceId}</title>
<style>
  @page { size: Letter; margin: 20mm; }
  body { font-family: Arial, Helvetica, sans-serif; color:#111827; margin:0; padding:0; }
  .wrap { max-width: 720px; margin:0 auto; padding:24px 28px; }
  .brand { display:flex; align-items:center; justify-content:space-between; border-bottom:3px solid #0284c7; padding-bottom:14px; margin-bottom:18px; }
  .brand h1 { margin:0; font-size:22px; color:#0c4a6e; letter-spacing:0.5px; }
  .brand .sub { font-size:12px; color:#6b7280; margin-top:2px; }
  .meta { text-align:right; font-size:12px; color:#374151; line-height:1.5; }
  .meta b { color:#111827; }
  .section-title { font-size:11px; font-weight:700; color:#6b7280; letter-spacing:1.5px; text-transform:uppercase; margin:18px 0 8px; }
  .card { border:1px solid #e5e7eb; border-radius:6px; padding:12px 14px; background:#f9fafb; font-size:13px; line-height:1.6; }
  table { width:100%; border-collapse:collapse; margin-top:6px; }
  thead th { text-align:left; font-size:11px; text-transform:uppercase; letter-spacing:0.6px; color:#374151; background:#f3f4f6; padding:9px 10px; border-bottom:2px solid #0284c7; }
  .totals { margin-top:14px; padding:12px 14px; background:#f0f9ff; border:1px solid #bae6fd; border-radius:6px; font-size:13px; display:flex; justify-content:space-between; align-items:center; }
  .totals strong { color:#0c4a6e; font-size:16px; }
  .notes { margin-top:14px; font-size:12px; color:#4b5563; }
  .footer { margin-top:36px; padding-top:14px; border-top:1px solid #e5e7eb; display:flex; justify-content:space-between; font-size:11px; color:#6b7280; }
  .sig { margin-top:48px; display:flex; justify-content:space-between; gap:30px; }
  .sig div { flex:1; border-top:1px solid #9ca3af; padding-top:6px; text-align:center; font-size:11px; color:#4b5563; }
  .actions { position:fixed; top:12px; right:12px; display:flex; gap:8px; }
  .actions button { padding:8px 14px; font-size:12px; border-radius:6px; border:none; cursor:pointer; font-weight:600; }
  .print-btn { background:#0284c7; color:white; }
  .close-btn { background:#e5e7eb; color:#374151; }
  @media print { .actions { display:none; } }
</style>
</head><body>
<div class="actions">
  <button class="print-btn" onclick="window.print()">Imprimir / Guardar PDF</button>
  <button class="close-btn" onclick="window.close()">Cerrar</button>
</div>
<div class="wrap">
  <div class="brand">
    <div>
      <h1>NOTA DE ENTREGA</h1>
      <div class="sub">Despacho a cliente mayorista</div>
    </div>
    <div class="meta">
      <div><b>N°:</b> ${invoiceId}</div>
      <div><b>Fecha:</b> ${escapeHtml(date)}</div>
      <div><b>Vendedor:</b> ${escapeHtml(seller)}</div>
    </div>
  </div>

  <div class="section-title">Cliente</div>
  <div class="card">
    <div><b>Nombre:</b> ${escapeHtml(client?.name ?? '-')}</div>
    <div><b>Teléfono:</b> ${escapeHtml(client?.phone || '-')}</div>
  </div>

  <div class="section-title">Productos despachados</div>
  <table>
    <thead>
      <tr>
        <th style="width:40px;">#</th>
        <th>Producto</th>
        <th style="width:80px;text-align:center;">Cantidad</th>
        <th style="width:80px;text-align:center;">Unidad</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>

  <div class="totals">
    <span>Total de productos: <b>${cart.length}</b></span>
    <strong>Total unidades: ${totalUnits}</strong>
  </div>

  ${notes ? `<div class="notes"><b>Observaciones:</b> ${escapeHtml(notes)}</div>` : ''}

  <div class="sig">
    <div>Entregado por</div>
    <div>Recibido por</div>
  </div>

  <div class="footer">
    <span>Agro Insumos Rangos</span>
    <span>Documento generado el ${escapeHtml(date)}</span>
  </div>
</div>
</body></html>`;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)
  );
}

function openInvoice(data: InvoiceData) {
  const html = buildInvoiceHTML(data);
  const win = window.open('', '_blank', 'width=900,height=1000');
  if (!win) {
    alert('El navegador bloqueó la ventana emergente. Permítela para ver el PDF.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function MayoristaCajaTab({ products, onSaleConfirmed, client, seller }: Props) {
  const [cart, setCart] = useState<MayoristaCartItem[]>([]);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [notes, setNotes] = useState('');
  const [success, setSuccess] = useState(false);
  const [lastInvoice, setLastInvoice] = useState<InvoiceData | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { todaySales, loading: salesLoading, fetchTodaySales, confirmSale } = useMayoristaSales();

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
    if (!client) { setErrorMsg('Debes seleccionar un cliente mayorista.'); return; }
    if (!client && seller !== 'Marco' && !notes.trim()) {
      setErrorMsg('Debes agregar una nota.');
      return;
    }
    setConfirming(true);
    setErrorMsg('');
    const savedCart = [...cart];
    const savedNotes = notes;
    const { error } = await confirmSale(cart, notes, seller, client?.name ?? '', client?.phone ?? '');
    setConfirming(false);
    if (error) {
      setErrorMsg(error);
      return;
    }
    clearCart();
    if (successTimer.current) clearTimeout(successTimer.current);
    setSuccess(true);
    successTimer.current = setTimeout(() => setSuccess(false), 10000);
    const invoice: InvoiceData = {
      client,
      cart: savedCart,
      notes: savedNotes,
      seller,
      date: new Date().toLocaleString('es-CO', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }),
      invoiceId: `M-${Date.now().toString().slice(-8)}`,
    };
    setLastInvoice(invoice);
    onSaleConfirmed();
  };

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);
  const todayCount = todaySales.length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <div className="flex items-center gap-3">
          <img src="/logo.jpeg" alt="Logo" className="w-12 h-12 rounded-xl object-cover shadow" />
          <div>
            <h2 className="font-bold text-slate-800 text-base leading-tight">Despacho Mayorista</h2>
            <p className="text-slate-400 text-xs">Agro Insumos Rangos</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Ventas hoy</p>
          <p className="text-2xl font-bold text-emerald-600">{todayCount}</p>
        </div>
      </div>

      {client && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-sky-600 flex items-center justify-center shrink-0">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">{client.name}</p>
            {client.phone && (
              <span className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <Phone className="w-3 h-3" />{client.phone}
              </span>
            )}
          </div>
        </div>
      )}

      {success && lastInvoice && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3 space-y-2">
          <div className="flex items-center gap-2 text-emerald-700 text-sm font-medium">
            <CheckCircle className="w-5 h-5 shrink-0" />
            Venta mayorista registrada correctamente.
          </div>
          <button
            onClick={() => openInvoice(lastInvoice)}
            className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
          >
            <FileText className="w-4 h-4" />Ver PDF e imprimir
          </button>
        </div>
      )}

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
          />
          {query && (
            <button type="button" onClick={() => { setQuery(''); setSuggestions([]); setErrorMsg(''); inputRef.current?.focus(); }} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          )}
          <button type="submit" className="px-3 py-1 bg-sky-600 text-white text-xs font-semibold rounded-lg hover:bg-sky-700 transition">
            Agregar
          </button>
        </div>

        {suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
            {suggestions.map((p) => (
              <button key={p.id} type="button" onClick={() => addToCart(p)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-sky-50 transition text-left border-b border-slate-100 last:border-0">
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

      {cart.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-slate-300 gap-3">
          <ShoppingCart className="w-14 h-14" />
          <p className="text-sm font-medium text-slate-400">El carrito está vacío</p>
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
            <button onClick={clearCart} className="text-xs text-red-400 hover:text-red-600 flex items-center gap-1">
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
                    <button onClick={() => updateQty(item.product.id, -1)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center">
                      <Minus className="w-3.5 h-3.5 text-slate-600" />
                    </button>
                    <span className={`w-8 text-center text-sm font-bold ${overStock ? 'text-red-600' : 'text-slate-800'}`}>{item.quantity}</span>
                    <button onClick={() => updateQty(item.product.id, 1)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center">
                      <Plus className="w-3.5 h-3.5 text-slate-600" />
                    </button>
                    <button onClick={() => removeItem(item.product.id)} className="w-8 h-8 rounded-full hover:bg-red-100 flex items-center justify-center ml-1">
                      <X className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 space-y-3">
            <input
              type="text"
              value={notes}
              onChange={(e) => { setNotes(e.target.value); setErrorMsg(''); }}
              placeholder="Nota / observación (opcional)"
              className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-sky-400 placeholder-slate-400"
            />
            <button
              onClick={handleConfirm}
              disabled={confirming || !client || cart.some((i) => i.quantity > i.product.quantity)}
              className="w-full py-3 rounded-xl font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 shadow-sm"
            >
              {confirming ? (
                <><Loader2 className="w-4 h-4 animate-spin" />Registrando...</>
              ) : (
                <><CheckCircle className="w-5 h-5" />Confirmar · {totalItems} unidad{totalItems !== 1 ? 'es' : ''}</>
              )}
            </button>
            {!client && (
              <p className="text-xs text-amber-600 text-center">
                Debes seleccionar un cliente antes de confirmar.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <button onClick={() => setShowHistory((v) => !v)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-500" />
            <span className="text-sm font-semibold text-slate-700">Despachos del día ({todayCount})</span>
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
                <p className="text-sm">Sin despachos hoy</p>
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
                        {sale.client_name && <span className="text-xs text-slate-600 font-medium truncate max-w-[140px]">{sale.client_name}</span>}
                      </div>
                      {sale.mayorista_sale_items && sale.mayorista_sale_items.length > 0 && (
                        <div className="space-y-0.5">
                          {sale.mayorista_sale_items.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between text-sm">
                              <span className="text-slate-700 truncate mr-2">{item.product_name}</span>
                              <span className="text-slate-500 shrink-0 font-medium">{item.quantity} {item.unit}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {sale.notes && <p className="text-xs text-slate-400 italic mt-1">{sale.notes}</p>}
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
