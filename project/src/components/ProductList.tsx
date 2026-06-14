import { Loader2, Package, X } from 'lucide-react';
import { Product } from '../types';
import { ProductCard } from './ProductCard';

interface ProductListProps {
  products: Product[];
  loading: boolean;
  filter: string;
  highlightId: string | null;
  onAdd: (product: Product) => void;
  onSubtract: (product: Product) => void;
  onDetails: (product: Product) => void;
  onClearFilter?: () => void;
}

export function ProductList({
  products,
  loading,
  filter,
  highlightId,
  onAdd,
  onSubtract,
  onDetails,
  onClearFilter,
}: ProductListProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span>Cargando productos...</span>
      </div>
    );
  }

  const filtered = filter.trim()
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(filter.toLowerCase()) ||
          (p.barcode && p.barcode.includes(filter))
      )
    : products;

  if (filtered.length === 0 && filter) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3">
        <Package className="w-12 h-12 opacity-30" />
        <p className="font-medium">Sin resultados para "{filter}"</p>
        {onClearFilter && (
          <button
            onClick={onClearFilter}
            className="mt-3 px-4 py-2 bg-sky-600 text-white rounded-lg text-sm hover:bg-sky-700 transition-colors flex items-center gap-2"
          >
            <X className="w-4 h-4" />
            Limpiar búsqueda
          </button>
        )}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3">
        <Package className="w-12 h-12 opacity-30" />
        <p className="font-medium">No hay productos aun</p>
        <p className="text-sm text-center max-w-xs">
          Usa el boton "+" para agregar tu primer producto.
        </p>
      </div>
    );
  }

  return (
    <div>
      {filter && (
        <div className="mb-4 p-3 bg-sky-50 border border-sky-200 rounded-lg flex items-center justify-between">
          <p className="text-sm text-sky-800">
            Mostrando <span className="font-semibold">{filtered.length}</span> producto{filtered.length !== 1 ? 's' : ''} para: <span className="font-mono font-semibold">"{filter}"</span>
          </p>
          {onClearFilter && (
            <button
              onClick={onClearFilter}
              className="p-1.5 hover:bg-sky-200 rounded-lg transition-colors text-sky-600"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
      <div className="space-y-2">
        {filtered.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            highlight={highlightId === p.id}
            onAdd={onAdd}
            onSubtract={onSubtract}
            onDetails={onDetails}
          />
        ))}
      </div>
    </div>
  );
}
