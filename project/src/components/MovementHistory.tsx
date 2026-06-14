import { useState } from 'react';
import {
  ArrowDownCircle, ArrowUpCircle, Loader2, History,
  RotateCcw, X, Minus, Plus, AlertCircle, CheckCircle
} from 'lucide-react';
import { Movement, Product } from '../types';

interface MovementHistoryProps {
  movements: Movement[];
  loading: boolean;
  products: Product[];
  onReturn: (productId: string, currentQty: number, quantity: number, notes: string) => Promise<{ error: string | null }>;
}

interface ReturnTarget {
  movement: Movement;
  currentQty: number;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('es-ES', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function ReturnModal({ target, onConfirm, onClose }: {
  target: ReturnTarget;
  onConfirm: (quantity: number, notes: string) => Promise<void>;
  onClose: () => void;
}) {
  const [quantity, setQuantity] = useState(target.movement.quantity);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    if (!notes.trim()) { setError('Escribe una nota explicando el motivo de la devolución.'); return; }
    setSaving(true);
    await onConfirm(quantity, notes);
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-sm bg-white rounded-t-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-amber-50">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-amber-600" />
            <span className="text-sm font-semibold text-amber-800">Registrar devolución</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Product info */}
          <div className="bg-slate-50 rounded-xl px-4 py-3 border border-slate-200">
            <p className="text-xs text-slate-400 mb-0.5">Producto</p>
            <p className="text-sm font-semibold text-slate-800">{target.movement.product?.name ?? 'Producto'}</p>
            <p className="text-xs text-slate-500 mt-1">
              Stock actual: <span className="font-semibold text-slate-700">{target.currentQty} {target.movement.product?.unit}</span>
            </p>
          </div>

          {/* Quantity selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-2">Cantidad a devolver</label>
            <div className="flex items-center gap-3 justify-center">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 flex items-center justify-center transition"
              >
                <Minus className="w-4 h-4 text-slate-600" />
              </button>
              <div className="text-center">
                <span className="text-3xl font-bold text-slate-800">{quantity}</span>
                <p className="text-xs text-slate-400">{target.movement.product?.unit}</p>
              </div>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 flex items-center justify-center transition"
              >
                <Plus className="w-4 h-4 text-slate-600" />
              </button>
            </div>
          </div>

          {/* Notes — required */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">
              Motivo de devolución <span className="text-red-400">*</span>
            </label>
            <textarea
              value={notes}
              onChange={(e) => { setNotes(e.target.value); setError(''); }}
              placeholder="Ej: Producto vencido, error en pedido, daño en empaque..."
              rows={3}
              className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 outline-none focus:border-amber-400 transition placeholder-slate-400 resize-none"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-500 text-xs bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />{error}
            </div>
          )}
        </div>

        <div className="px-4 pb-6 pt-2 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-amber-500 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
          >
            {saving
              ? <><Loader2 className="w-4 h-4 animate-spin" />Registrando...</>
              : <><CheckCircle className="w-4 h-4" />Confirmar</>
            }
          </button>
        </div>
      </div>
    </div>
  );
}

export function MovementHistory({ movements, loading, products, onReturn }: MovementHistoryProps) {
  const [returnTarget, setReturnTarget] = useState<ReturnTarget | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  const openReturn = (m: Movement) => {
    const prod = products.find((p) => p.id === m.product_id);
    setReturnTarget({ movement: m, currentQty: prod?.quantity ?? 0 });
  };

  const handleConfirmReturn = async (quantity: number, notes: string) => {
    if (!returnTarget) return;
    const { error } = await onReturn(
      returnTarget.movement.product_id,
      returnTarget.currentQty,
      quantity,
      notes
    );
    if (!error) {
      setSuccessId(returnTarget.movement.id);
      setReturnTarget(null);
      setTimeout(() => setSuccessId(null), 3000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span>Cargando historial...</span>
      </div>
    );
  }

  if (movements.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3">
        <History className="w-12 h-12 opacity-30" />
        <p className="font-medium">No hay movimientos aun</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-2">
        {movements.map((m) => {
          const isReturn = m.type === 'return';
          const isIn = m.type === 'in';
          const justReturned = successId === m.id;

          const cardBg = isReturn
            ? 'bg-amber-950 border-amber-800'
            : 'bg-white border-slate-100';
          const iconColor = isReturn
            ? 'text-amber-400'
            : isIn ? 'text-sky-500' : 'text-red-500';
          const nameColor = isReturn ? 'text-amber-100' : 'text-slate-800';
          const amountColor = isReturn
            ? 'text-amber-300'
            : isIn ? 'text-sky-600' : 'text-red-500';
          const notesColor = isReturn ? 'text-amber-300/80' : 'text-slate-500';
          const dateColor = isReturn ? 'text-amber-400/60' : 'text-slate-400';

          return (
            <div
              key={m.id}
              className={`rounded-xl border shadow-sm p-4 flex items-start gap-3 transition-all ${cardBg} ${justReturned ? 'ring-2 ring-amber-400' : ''}`}
            >
              <div className={`mt-0.5 shrink-0 ${iconColor}`}>
                {isReturn
                  ? <RotateCcw className="w-5 h-5" />
                  : isIn
                    ? <ArrowUpCircle className="w-5 h-5" />
                    : <ArrowDownCircle className="w-5 h-5" />
                }
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-sm font-semibold truncate ${nameColor}`}>
                    {m.product?.name ?? 'Producto eliminado'}
                    {isReturn && (
                      <span className="ml-2 text-xs font-bold bg-amber-700 text-amber-200 px-1.5 py-0.5 rounded-full">
                        DEVOLUCION
                      </span>
                    )}
                  </p>
                  <span className={`text-sm font-bold shrink-0 ${amountColor}`}>
                    {isReturn ? '+' : isIn ? '+' : '-'}{m.quantity} {m.product?.unit ?? ''}
                  </span>
                </div>
                {m.notes && (
                  <p className={`text-xs mt-0.5 truncate ${notesColor}`}>{m.notes}</p>
                )}
                <div className="flex items-center justify-between mt-1">
                  <p className={`text-xs ${dateColor}`}>{formatDate(m.created_at)}</p>
                  {!isReturn && (
                    <button
                      onClick={() => openReturn(m)}
                      className="text-xs text-slate-400 hover:text-amber-600 transition flex items-center gap-1 ml-2"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Devolución
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {returnTarget && (
        <ReturnModal
          target={returnTarget}
          onConfirm={handleConfirmReturn}
          onClose={() => setReturnTarget(null)}
        />
      )}
    </>
  );
}
