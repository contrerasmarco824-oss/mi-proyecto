import { useState } from 'react';
import { X, Plus, Trash2, Loader2, CheckCircle, Layers, AlertCircle } from 'lucide-react';
import { ProductFormData } from '../types';

interface Props {
  onConfirm: (rows: ProductFormData[]) => Promise<{ error: string | null; inserted: number }>;
  onClose: () => void;
}

const UNITS = ['unidad', 'kg', 'g', 'litro', 'ml', 'caja', 'paquete', 'metro', 'par'];

type Row = ProductFormData & { _id: number };

const makeRow = (id: number): Row => ({
  _id: id,
  name: '',
  barcode: '',
  quantity: 0,
  min_quantity: 0,
  unit: 'unidad',
  description: '',
});

export function BulkAddProductsModal({ onConfirm, onClose }: Props) {
  const [rows, setRows] = useState<Row[]>([makeRow(1), makeRow(2), makeRow(3)]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextId = () => Math.max(0, ...rows.map((r) => r._id)) + 1;

  const update = (id: number, field: keyof ProductFormData, value: string | number) => {
    setRows((rs) => rs.map((r) => (r._id === id ? { ...r, [field]: value } : r)));
    setError(null);
  };

  const addRow = () => setRows((rs) => [...rs, makeRow(nextId())]);

  const addMany = (n: number) => {
    setRows((rs) => {
      let id = Math.max(0, ...rs.map((r) => r._id));
      const extra: Row[] = [];
      for (let i = 0; i < n; i++) extra.push(makeRow(++id));
      return [...rs, ...extra];
    });
  };

  const removeRow = (id: number) => setRows((rs) => (rs.length > 1 ? rs.filter((r) => r._id !== id) : rs));

  const clearRow = (id: number) => {
    setRows((rs) =>
      rs.map((r) => (r._id === id ? { ...makeRow(r._id) } : r)),
    );
  };

  const validCount = rows.filter((r) => r.name.trim().length > 0).length;

  const handleSubmit = async () => {
    if (validCount === 0) {
      setError('Agrega al menos un producto con nombre.');
      return;
    }
    setSaving(true);
    const { error: err } = await onConfirm(rows);
    setSaving(false);
    if (err) {
      setError(err);
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full sm:max-w-5xl sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-gradient-to-r from-sky-50 to-emerald-50">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-sky-600 flex items-center justify-center text-white shadow-sm">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-base leading-tight">Carga masiva de productos</h2>
              <p className="text-xs text-slate-500">Llena varias filas a la vez — solo administradores</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/70 text-slate-500" aria-label="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          {/* Desktop/tablet grid */}
          <div className="hidden md:block">
            <div className="min-w-full">
              <div className="grid grid-cols-[40px_minmax(180px,2fr)_minmax(140px,1fr)_90px_90px_110px_minmax(160px,1.5fr)_40px] gap-0 text-[11px] font-bold uppercase tracking-wide text-slate-500 bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                <div className="px-2 py-2 text-center">#</div>
                <div className="px-2 py-2">Nombre *</div>
                <div className="px-2 py-2">Código</div>
                <div className="px-2 py-2">Cant.</div>
                <div className="px-2 py-2">Mínimo</div>
                <div className="px-2 py-2">Unidad</div>
                <div className="px-2 py-2">Descripción</div>
                <div />
              </div>

              {rows.map((r, idx) => {
                const hasName = r.name.trim().length > 0;
                return (
                  <div
                    key={r._id}
                    className={`grid grid-cols-[40px_minmax(180px,2fr)_minmax(140px,1fr)_90px_90px_110px_minmax(160px,1.5fr)_40px] gap-0 border-b border-slate-100 items-center ${
                      hasName ? 'bg-white hover:bg-sky-50/40' : 'bg-slate-50/40'
                    }`}
                  >
                    <div className="px-2 py-2 text-xs text-slate-400 text-center font-mono">{idx + 1}</div>
                    <div className="px-2 py-1.5">
                      <input
                        type="text"
                        value={r.name}
                        onChange={(e) => update(r._id, 'name', e.target.value)}
                        placeholder="Nombre del producto"
                        className="w-full border border-transparent hover:border-slate-200 focus:border-sky-400 rounded-md px-2 py-1.5 text-sm outline-none bg-transparent"
                      />
                    </div>
                    <div className="px-2 py-1.5">
                      <input
                        type="text"
                        value={r.barcode}
                        onChange={(e) => update(r._id, 'barcode', e.target.value)}
                        placeholder="Código"
                        className="w-full border border-transparent hover:border-slate-200 focus:border-sky-400 rounded-md px-2 py-1.5 text-sm outline-none bg-transparent font-mono"
                      />
                    </div>
                    <div className="px-2 py-1.5">
                      <input
                        type="number"
                        min={0}
                        value={r.quantity}
                        onChange={(e) => update(r._id, 'quantity', parseInt(e.target.value) || 0)}
                        className="w-full border border-transparent hover:border-slate-200 focus:border-sky-400 rounded-md px-2 py-1.5 text-sm outline-none bg-transparent"
                      />
                    </div>
                    <div className="px-2 py-1.5">
                      <input
                        type="number"
                        min={0}
                        value={r.min_quantity}
                        onChange={(e) => update(r._id, 'min_quantity', parseInt(e.target.value) || 0)}
                        className="w-full border border-transparent hover:border-slate-200 focus:border-sky-400 rounded-md px-2 py-1.5 text-sm outline-none bg-transparent"
                      />
                    </div>
                    <div className="px-2 py-1.5">
                      <select
                        value={r.unit}
                        onChange={(e) => update(r._id, 'unit', e.target.value)}
                        className="w-full border border-transparent hover:border-slate-200 focus:border-sky-400 rounded-md px-2 py-1.5 text-sm outline-none bg-transparent"
                      >
                        {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </div>
                    <div className="px-2 py-1.5">
                      <input
                        type="text"
                        value={r.description}
                        onChange={(e) => update(r._id, 'description', e.target.value)}
                        placeholder="Descripción opcional"
                        className="w-full border border-transparent hover:border-slate-200 focus:border-sky-400 rounded-md px-2 py-1.5 text-sm outline-none bg-transparent"
                      />
                    </div>
                    <div className="px-1 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => (hasName ? clearRow(r._id) : removeRow(r._id))}
                        disabled={!hasName && rows.length === 1}
                        className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-30 transition"
                        aria-label={hasName ? 'Limpiar fila' : 'Eliminar fila'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile stacked cards */}
          <div className="md:hidden p-3 space-y-3">
            {rows.map((r, idx) => (
              <div key={r._id} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">Producto #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeRow(r._id)}
                    disabled={rows.length === 1}
                    className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-30 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="text"
                  value={r.name}
                  onChange={(e) => update(r._id, 'name', e.target.value)}
                  placeholder="Nombre *"
                  className="w-full border-2 border-slate-200 focus:border-sky-400 rounded-lg px-3 py-2 text-sm outline-none"
                />
                <input
                  type="text"
                  value={r.barcode}
                  onChange={(e) => update(r._id, 'barcode', e.target.value)}
                  placeholder="Código de barras"
                  className="w-full border-2 border-slate-200 focus:border-sky-400 rounded-lg px-3 py-2 text-sm outline-none font-mono"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={r.quantity}
                    onChange={(e) => update(r._id, 'quantity', parseInt(e.target.value) || 0)}
                    placeholder="Cant."
                    className="w-full border-2 border-slate-200 focus:border-sky-400 rounded-lg px-2 py-2 text-sm outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={r.min_quantity}
                    onChange={(e) => update(r._id, 'min_quantity', parseInt(e.target.value) || 0)}
                    placeholder="Mín."
                    className="w-full border-2 border-slate-200 focus:border-sky-400 rounded-lg px-2 py-2 text-sm outline-none"
                  />
                  <select
                    value={r.unit}
                    onChange={(e) => update(r._id, 'unit', e.target.value)}
                    className="w-full border-2 border-slate-200 focus:border-sky-400 rounded-lg px-2 py-2 text-sm outline-none bg-white"
                  >
                    {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <input
                  type="text"
                  value={r.description}
                  onChange={(e) => update(r._id, 'description', e.target.value)}
                  placeholder="Descripción"
                  className="w-full border-2 border-slate-200 focus:border-sky-400 rounded-lg px-3 py-2 text-sm outline-none"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addRow}
            className="flex items-center gap-1 text-xs font-semibold text-sky-700 bg-white border border-sky-200 hover:bg-sky-50 rounded-lg px-3 py-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" /> Añadir fila
          </button>
          <button
            type="button"
            onClick={() => addMany(5)}
            className="text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg px-3 py-1.5 transition"
          >
            +5
          </button>
          <button
            type="button"
            onClick={() => addMany(10)}
            className="text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg px-3 py-1.5 transition"
          >
            +10
          </button>
          <div className="ml-auto text-xs text-slate-500">
            <span className="font-bold text-slate-700">{validCount}</span> de {rows.length} listos
          </div>
        </div>

        {error && (
          <div className="mx-4 mb-3 flex items-start gap-2 text-red-600 text-xs bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-px" />
            {error}
          </div>
        )}

        <div className="px-4 pb-5 pt-3 border-t border-slate-100 flex gap-3 safe-bottom">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving || validCount === 0}
            className="flex-[2] py-3 rounded-xl text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2 shadow-sm"
          >
            {saving ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Guardando {validCount}...</>
            ) : (
              <><CheckCircle className="w-4 h-4" /> Guardar {validCount} producto{validCount !== 1 ? 's' : ''}</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
