import { useState } from 'react';
import { X, Minus, Plus, Loader2 } from 'lucide-react';
import { Product, StockMovementData } from '../types';

interface StockModalProps {
  product: Product;
  initialType?: 'in' | 'out';
  onConfirm: (data: StockMovementData) => Promise<void>;
  onClose: () => void;
}

export function StockModal({ product, initialType = 'in', onConfirm, onClose }: StockModalProps) {
  const [type, setType] = useState<'in' | 'out'>(initialType);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleQuantityChange = (val: string) => {
    const num = parseInt(val);
    if (!isNaN(num) && num >= 1) setQuantity(num);
  };

  const adjust = (delta: number) => {
    setQuantity((q) => Math.max(1, q + delta));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    await onConfirm({ type, quantity, notes });
    setLoading(false);
  };

  const preview = type === 'in' ? product.quantity + quantity : product.quantity - quantity;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-slate-100">
          <div>
            <h2 className="font-bold text-slate-800 text-base">{product.name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stock actual: <span className="font-semibold text-slate-700">{product.quantity} {product.unit}</span>
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 pt-4 pb-6 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType('in')}
              className={`py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all border-2 ${
                type === 'in'
                  ? 'bg-sky-600 text-white border-sky-600 shadow-md shadow-sky-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300'
              }`}
            >
              <Plus className="w-4 h-4" />
              Entrada
            </button>
            <button
              type="button"
              onClick={() => setType('out')}
              className={`py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all border-2 ${
                type === 'out'
                  ? 'bg-red-500 text-white border-red-500 shadow-md shadow-red-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-red-300'
              }`}
            >
              <Minus className="w-4 h-4" />
              Salida
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wide">
              Cantidad
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjust(-1)}
                className="w-11 h-11 rounded-xl border-2 border-slate-200 hover:border-slate-300 bg-slate-50 flex items-center justify-center text-slate-600 text-xl font-bold active:bg-slate-200 transition-colors"
              >
                −
              </button>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => handleQuantityChange(e.target.value)}
                className="flex-1 text-center text-2xl font-bold text-slate-800 border-2 border-slate-200 rounded-xl py-2 focus:border-sky-400 outline-none"
              />
              <button
                type="button"
                onClick={() => adjust(1)}
                className="w-11 h-11 rounded-xl border-2 border-slate-200 hover:border-slate-300 bg-slate-50 flex items-center justify-center text-slate-600 text-xl font-bold active:bg-slate-200 transition-colors"
              >
                +
              </button>
            </div>
          </div>

          <div className={`rounded-xl px-4 py-3 text-sm font-medium text-center ${
            preview < 0
              ? 'bg-red-50 text-red-600 border border-red-200'
              : 'bg-slate-50 text-slate-700 border border-slate-200'
          }`}>
            {preview < 0
              ? 'No hay suficiente stock'
              : <>Nuevo stock: <span className="font-bold text-slate-900">{preview} {product.unit}</span></>
            }
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wide">
              Notas (opcional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej: Compra proveedor XYZ"
              className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-sky-400 outline-none"
            />
          </div>

          {error && (
            <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || preview < 0}
            className={`w-full py-3.5 rounded-xl font-bold text-white text-sm transition-all flex items-center justify-center gap-2 ${
              type === 'in'
                ? 'bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300'
                : 'bg-red-500 hover:bg-red-600 disabled:bg-slate-300'
            }`}
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Guardando...</>
            ) : (
              type === 'in' ? 'Registrar Entrada' : 'Registrar Salida'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
