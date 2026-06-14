import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { Product, ProductFormData } from '../types';

interface AddProductModalProps {
  product?: Product;
  onConfirm: (data: ProductFormData) => Promise<{ error: string | null }>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}

const UNITS = ['unidad', 'kg', 'g', 'litro', 'ml', 'caja', 'paquete', 'metro', 'par'];

const emptyForm: ProductFormData = {
  name: '',
  barcode: '',
  quantity: 0,
  min_quantity: 0,
  unit: 'unidad',
  description: '',
};

export function AddProductModal({ product, onConfirm, onDelete, onClose }: AddProductModalProps) {
  const [form, setForm] = useState<ProductFormData>(
    product
      ? {
          name: product.name,
          barcode: product.barcode || '',
          quantity: product.quantity,
          min_quantity: product.min_quantity,
          unit: product.unit,
          description: product.description,
        }
      : emptyForm
  );
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = (field: keyof ProductFormData, value: string | number) => {
    setForm((f) => ({ ...f, [field]: value }));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('El nombre es obligatorio.'); return; }
    setLoading(true);
    const { error } = await onConfirm(form);
    setLoading(false);
    if (error) { setError(error); return; }
    onClose();
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    setDeleting(true);
    await onDelete();
    setDeleting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-slate-100 sticky top-0 bg-white z-10">
          <h2 className="font-bold text-slate-800 text-base">
            {product ? 'Editar producto' : 'Nuevo producto'}
          </h2>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 pt-4 pb-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Nombre *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="Ej: Leche entera 1L"
              className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-sky-400 outline-none"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Codigo de barras
            </label>
            <input
              type="text"
              value={form.barcode}
              onChange={(e) => set('barcode', e.target.value)}
              placeholder="Escanear o escribir codigo"
              className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm font-mono focus:border-sky-400 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {!product && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                  Cantidad inicial
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.quantity}
                  onChange={(e) => set('quantity', parseInt(e.target.value) || 0)}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-sky-400 outline-none"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                Alerta minima
              </label>
              <input
                type="number"
                min={0}
                value={form.min_quantity}
                onChange={(e) => set('min_quantity', parseInt(e.target.value) || 0)}
                className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-sky-400 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                Unidad
              </label>
              <select
                value={form.unit}
                onChange={(e) => set('unit', e.target.value)}
                className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-sky-400 outline-none bg-white"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Descripcion
            </label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Descripcion breve (opcional)"
              className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-sky-400 outline-none"
            />
          </div>

          {error && (
            <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl font-bold text-white text-sm bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Guardando...</>
            ) : (
              product ? 'Guardar cambios' : 'Agregar producto'
            )}
          </button>

          {product && onDelete && (
            <div>
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full py-2.5 rounded-xl text-sm text-red-500 hover:bg-red-50 transition-colors font-medium"
                >
                  Eliminar producto
                </button>
              ) : (
                <div className="bg-red-50 rounded-xl p-3 space-y-2">
                  <p className="text-sm text-red-700 font-medium text-center">
                    ¿Confirmar eliminacion? Esta accion no se puede deshacer.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="py-2 rounded-lg text-sm text-slate-600 bg-white border border-slate-200 font-medium"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={deleting}
                      className="py-2 rounded-lg text-sm text-white bg-red-500 hover:bg-red-600 font-medium flex items-center justify-center gap-1"
                    >
                      {deleting ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                      Eliminar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
