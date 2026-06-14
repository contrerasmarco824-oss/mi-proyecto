import { AlertTriangle, Barcode, ChevronRight, Minus, Package, Plus } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onAdd: (product: Product) => void;
  onSubtract: (product: Product) => void;
  onDetails: (product: Product) => void;
  highlight?: boolean;
}

export function ProductCard({ product, onAdd, onSubtract, onDetails, highlight }: ProductCardProps) {
  const isLow = product.quantity <= product.min_quantity && product.min_quantity > 0;
  const isEmpty = product.quantity === 0;

  return (
    <div
      className={`bg-white rounded-xl shadow-sm border-2 transition-all duration-300 ${
        highlight ? 'border-sky-400 shadow-sky-100 shadow-md scale-[1.01]' : 'border-slate-100'
      }`}
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-sky-500 shrink-0" />
              <h3 className="font-semibold text-slate-800 text-sm leading-tight truncate">
                {product.name}
              </h3>
            </div>
            {product.barcode && (
              <div className="flex items-center gap-1 mt-1">
                <Barcode className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="text-xs text-slate-400 font-mono">{product.barcode}</span>
              </div>
            )}
            {product.description && (
              <p className="text-xs text-slate-500 mt-1 leading-tight line-clamp-1">
                {product.description}
              </p>
            )}
          </div>
          <button
            onClick={() => onDetails(product)}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg shrink-0"
            aria-label="Detalles"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            <div className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${
              isEmpty ? 'bg-red-100' : isLow ? 'bg-amber-100' : 'bg-emerald-100'
            }`}>
              {(isEmpty || isLow) && (
                <AlertTriangle className={`w-3.5 h-3.5 ${isEmpty ? 'text-red-500' : 'text-amber-500'}`} />
              )}
              <span className={`text-lg font-bold ${
                isEmpty ? 'text-red-600' : isLow ? 'text-amber-600' : 'text-emerald-700'
              }`}>
                {product.quantity}
              </span>
              <span className={`text-xs ${
                isEmpty ? 'text-red-500' : isLow ? 'text-amber-500' : 'text-emerald-600'
              }`}>
                {product.unit}
              </span>
            </div>
            {isLow && !isEmpty && (
              <span className="text-xs text-amber-600 font-medium">Stock bajo</span>
            )}
            {isEmpty && (
              <span className="text-xs text-red-600 font-medium">Sin stock</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onSubtract(product)}
              className="w-9 h-9 rounded-xl bg-red-50 hover:bg-red-100 active:bg-red-200 text-red-600 flex items-center justify-center transition-colors border border-red-100"
              aria-label="Restar"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={() => onAdd(product)}
              className="w-9 h-9 rounded-xl bg-sky-50 hover:bg-sky-100 active:bg-sky-200 text-sky-600 flex items-center justify-center transition-colors border border-sky-100"
              aria-label="Agregar"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
