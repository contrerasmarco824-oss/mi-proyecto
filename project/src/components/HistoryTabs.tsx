import { useState } from 'react';
import { Receipt, ArrowLeftRight } from 'lucide-react';
import { Movement, Product } from '../types';
import { SalesHistory, SalesHistoryVariant } from './SalesHistory';
import { MovementHistory } from './MovementHistory';

interface Props {
  variant: SalesHistoryVariant;
  movements: Movement[];
  loadingMovements: boolean;
  products: Product[];
  onReturn: (productId: string, currentQty: number, quantity: number, notes: string) => Promise<{ error: string | null }>;
}

type View = 'ventas' | 'movimientos';

export function HistoryTabs({ variant, movements, loadingMovements, products, onReturn }: Props) {
  const [view, setView] = useState<View>('ventas');

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex">
        <button
          onClick={() => setView('ventas')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold transition ${
            view === 'ventas' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Receipt className="w-4 h-4" />
          Ventas
        </button>
        <button
          onClick={() => setView('movimientos')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold transition ${
            view === 'movimientos' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ArrowLeftRight className="w-4 h-4" />
          Movimientos
        </button>
      </div>

      {view === 'ventas' ? (
        <SalesHistory variant={variant} />
      ) : (
        <MovementHistory
          movements={movements}
          loading={loadingMovements}
          products={products}
          onReturn={onReturn}
        />
      )}
    </div>
  );
}
