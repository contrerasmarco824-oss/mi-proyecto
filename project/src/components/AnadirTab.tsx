import { useState, useRef } from 'react';
import {
  Search, X, Plus, Minus, CheckCircle, Trash2,
  Loader2, PackagePlus, Package
} from 'lucide-react';
import { Product } from '../types';
import { supabase } from '../lib/supabase';

interface CartItem {
  product: Product;
  quantity: number;
}

interface AnadirTabProps {
  products: Product[];
  onStockAdded: () => void;
}

export function AnadirTab({ products, onStockAdded }: AnadirTabProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [notes, setNotes] = useState('');
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirming, setConfirming] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const searchProducts = (q: string) => {
    setQuery(q);
    setErrorMsg('');
    if (!q.trim()) { setSuggestions([]); return; }
    const lq = q.toLowerCase();
    const results = products.filter(
      (p) =>
        (p.barcode && p.barcode.includes(q.trim())) ||
        p.name.toLowerCase().includes(lq)
    ).slice(0, 6);
    setSuggestions(results);
  };

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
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
      prev
        .map((i) =>
          i.product.id === productId
            ? { ...i, quantity: Math.max(0, i.quantity + delta) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const removeItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setNotes('');
    setErrorMsg('');
  };

  const handleConfirm = async () => {
    if (cart.length === 0) return;
    setConfirming(true);
    setErrorMsg('');

    for (const item of cart) {
      const { error: movErr } = await supabase.from('movements').insert([{
        product_id: item.product.id,
        type: 'in',
        quantity: item.quantity,
        notes: notes.trim() ? `Entrada caja - ${notes.trim()}` : 'Entrada caja',
      }]);
      if (movErr) { setErrorMsg(movErr.message); setConfirming(false); return; }

      const { error: updErr } = await supabase
        .from('products')
        .update({ quantity: item.product.quantity + item.quantity })
        .eq('id', item.product.id);
      if (updErr) { setErrorMsg(updErr.message); setConfirming(false); return; }
    }

    setConfirming(false);
    clearCart();
    if (successTimer.current) clearTimeout(successTimer.current);
    setSuccess(true);
    successTimer.current = setTimeout(() => setSuccess(false), 3000);
    onStockAdded();
  };

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="flex flex-col gap-4">
      {/* Header with logo */}
      <div className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <img src="/logo.jpeg" alt="Logo" className="w-12 h-12 rounded-xl object-cover shadow" />
        <div>
          <h2 className="font-bold text-slate-800 text-base leading-tight">Añadir Stock</h2>
          <p className="text-slate-400 text-xs">Agro Insumos Rangos</p>
        </div>
      </div>

      {/* Success banner */}
      {success && (
        <div className="flex items-center gap-2 bg-sky-50 border border-sky-300 text-sky-700 rounded-xl p-3 text-sm font-medium">
          <CheckCircle className="w-5 h-5 shrink-0" />
          Stock actualizado correctamente en el inventario.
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
            <button
              type="button"
              onClick={() => { setQuery(''); setSuggestions([]); setErrorMsg(''); inputRef.current?.focus(); }}
              className="text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            className="px-3 py-1 bg-sky-600 text-white text-xs font-semibold rounded-lg hover:bg-sky-700 active:bg-sky-800 transition"
          >
            Agregar
          </button>
        </div>

        {suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
            {suggestions.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => addToCart(p)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-sky-50 active:bg-sky-100 transition text-left border-b border-slate-100 last:border-0"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">{p.name}</p>
                  {p.barcode && <p className="text-xs text-slate-400 font-mono">{p.barcode}</p>}
                </div>
                <span className="text-sm font-semibold text-slate-500 shrink-0 ml-3">
                  {p.quantity} {p.unit}
                </span>
              </button>
            ))}
          </div>
        )}

        {errorMsg && (
          <p className="mt-1.5 text-xs text-red-500 pl-1">{errorMsg}</p>
        )}
      </form>

      {/* Cart */}
      {cart.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-slate-300 gap-3">
          <PackagePlus className="w-14 h-14" />
          <p className="text-sm font-medium text-slate-400">Sin productos seleccionados</p>
          <p className="text-xs text-slate-300 text-center">
            Busca un producto por nombre o código y define la cantidad a añadir
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-sky-600" />
              <span className="text-sm font-semibold text-slate-700">
                {cart.length} producto{cart.length !== 1 ? 's' : ''} · +{totalItems} unidad{totalItems !== 1 ? 'es' : ''}
              </span>
            </div>
            <button
              onClick={clearCart}
              className="text-xs text-red-400 hover:text-red-600 transition flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpiar
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {cart.map((item) => (
              <div key={item.product.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{item.product.name}</p>
                  <p className="text-xs text-slate-400">
                    Stock actual: {item.product.quantity} {item.product.unit}
                    <span className="text-emerald-600 font-semibold ml-1">
                      → {item.product.quantity + item.quantity}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => updateQty(item.product.id, -1)}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 flex items-center justify-center transition"
                  >
                    <Minus className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold text-sky-700">
                    +{item.quantity}
                  </span>
                  <button
                    onClick={() => updateQty(item.product.id, 1)}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 flex items-center justify-center transition"
                  >
                    <Plus className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                  <button
                    onClick={() => removeItem(item.product.id)}
                    className="w-8 h-8 rounded-full hover:bg-red-100 flex items-center justify-center transition ml-1"
                  >
                    <X className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 space-y-3">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Nota opcional (proveedor, lote, factura...)"
              className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-sky-400 transition placeholder-slate-400"
            />
            <button
              onClick={handleConfirm}
              disabled={confirming}
              className="w-full py-3 rounded-xl font-semibold text-white bg-sky-600 hover:bg-sky-700 active:bg-sky-800 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 shadow-sm"
            >
              {confirming ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Actualizando stock...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Confirmar entrada · +{totalItems} unidad{totalItems !== 1 ? 'es' : ''}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
