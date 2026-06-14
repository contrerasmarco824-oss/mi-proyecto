import { useState, useEffect } from 'react';
import {
  Users, Package, ShoppingCart, PackagePlus, BarChart2, Plus, History, DownloadCloud, Layers,
} from 'lucide-react';
import { MayoristaClient, Product, StockMovementData } from '../types';
import { useMayoristaProducts } from '../hooks/useMayoristaProducts';
import { useMayoristaMovements } from '../hooks/useMayoristaMovements';
import { MayoristaClientesTab } from './MayoristaClientesTab';
import { MayoristaCajaTab } from './MayoristaCajaTab';
import { MayoristaAnadirTab } from './MayoristaAnadirTab';
import { MayoristaGraficaTab } from './MayoristaGraficaTab';
import { HistoryTabs } from './HistoryTabs';
import { ProductList } from './ProductList';
import { SearchBar } from './SearchBar';
import { AddProductModal } from './AddProductModal';
import { BulkAddProductsModal } from './BulkAddProductsModal';
import { StockModal } from './StockModal';

type SubTab = 'clientes' | 'inventario' | 'restar' | 'anadir' | 'grafica' | 'historial';

interface Props {
  seller: string;
  onUnlockedChange?: (unlocked: boolean) => void;
}

export function MayoristaTab({ seller, onUnlockedChange }: Props) {
  const [subTab, setSubTab] = useState<SubTab>('clientes');
  const [activeClient, setActiveClient] = useState<MayoristaClient | null>(null);
  const [filterText, setFilterText] = useState('');
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<Product | 'new' | null>(null);
  const [stockTarget, setStockTarget] = useState<{ product: Product; type: 'in' | 'out' } | null>(null);

  const {
    products, loading, fetchProducts, addProduct, addProductsBulk, updateProduct, deleteProduct,
    applyMovement, searchProduct, syncFromMain,
  } = useMayoristaProducts();
  const [syncing, setSyncing] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);

  const {
    movements, loading: loadingMovements, fetchMovements, applyReturn,
  } = useMayoristaMovements();

  useEffect(() => {
    onUnlockedChange?.(true);
    return () => onUnlockedChange?.(false);
  }, [onUnlockedChange]);

  useEffect(() => {
    fetchProducts();
    fetchMovements();
  }, [fetchProducts, fetchMovements]);

  const handleStockDone = async (data: StockMovementData) => {
    if (!stockTarget) return;
    const { error } = await applyMovement(stockTarget.product, data);
    if (error) alert(error);
    else setStockTarget(null);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Sub-nav */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory">
          {([
            { id: 'clientes', label: 'Clientes', icon: Users },
            { id: 'inventario', label: 'Inventario', icon: Package },
            { id: 'restar', label: 'Restar', icon: ShoppingCart },
            { id: 'anadir', label: 'Añadir', icon: PackagePlus },
            { id: 'grafica', label: 'Gráfica', icon: BarChart2 },
            { id: 'historial', label: 'Historial', icon: History },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setSubTab(id)}
              className={`flex-1 min-w-[72px] snap-start flex flex-col items-center gap-1 py-2.5 transition-colors text-xs font-medium ${
                subTab === id ? 'text-sky-600 border-b-2 border-sky-600 bg-sky-50' : 'text-slate-500 hover:text-slate-700 border-b-2 border-transparent'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'clientes' && (
        <MayoristaClientesTab
          onClientSelected={(c) => {
            setActiveClient(c);
            setSubTab('restar');
          }}
        />
      )}

      {subTab === 'inventario' && (
        <div className="relative">
          <div className="mb-4 flex flex-col gap-3">
            <SearchBar onSearch={searchProduct} onSelect={(p, q) => { setFilterText(q); setHighlightId(p.id); setTimeout(() => setHighlightId(null), 2500); }} />
            <button
              onClick={async () => {
                if (!confirm('Esto copiará todos los productos del inventario principal al mayorista con stock en 0. Los productos ya existentes se omiten. ¿Continuar?')) return;
                setSyncing(true);
                const { error, added } = await syncFromMain();
                setSyncing(false);
                if (error) alert('Error: ' + error);
                else alert(added === 0 ? 'No hay productos nuevos para copiar.' : `Se agregaron ${added} producto(s) al inventario mayorista.`);
              }}
              disabled={syncing}
              className="w-full py-2.5 rounded-xl bg-white border-2 border-dashed border-slate-300 hover:border-sky-400 hover:bg-sky-50 text-slate-600 hover:text-sky-700 font-medium text-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <DownloadCloud className={`w-4 h-4 ${syncing ? 'animate-pulse' : ''}`} />
              {syncing ? 'Copiando...' : 'Copiar productos desde inventario principal'}
            </button>
          </div>
          <ProductList
            products={products}
            loading={loading}
            filter={filterText}
            highlightId={highlightId}
            readonly={true}
            onAdd={(p) => setStockTarget({ product: p, type: 'in' })}
            onSubtract={(p) => setStockTarget({ product: p, type: 'out' })}
            onDetails={(p) => setEditTarget(p)}
            onClearFilter={() => setFilterText('')}
          />

          <button
            onClick={() => setBulkOpen(true)}
            className="fixed right-4 w-12 h-12 rounded-full bg-white hover:bg-slate-50 text-sky-700 border-2 border-sky-200 shadow-lg flex items-center justify-center transition z-30 hover:scale-105"
            style={{ bottom: 'calc(11rem + env(safe-area-inset-bottom))' }}
            aria-label="Carga masiva mayorista"
            title="Carga masiva"
          >
            <Layers className="w-5 h-5" />
          </button>
          <button
            onClick={() => setEditTarget('new')}
            className="fixed bottom-24 right-4 w-14 h-14 rounded-full bg-sky-600 hover:bg-sky-700 text-white shadow-xl flex items-center justify-center transition z-30 hover:scale-105"
            aria-label="Agregar producto mayorista"
          >
            <Plus className="w-7 h-7" />
          </button>
        </div>
      )}

      {subTab === 'restar' && (
        <MayoristaCajaTab
          products={products}
          client={activeClient}
          seller={seller}
          onSaleConfirmed={fetchProducts}
        />
      )}

      {subTab === 'anadir' && (
        <MayoristaAnadirTab products={products} onStockAdded={fetchProducts} />
      )}

      {subTab === 'grafica' && <MayoristaGraficaTab />}

      {subTab === 'historial' && (
        <HistoryTabs
          variant="mayorista"
          movements={movements}
          loadingMovements={loadingMovements}
          products={products}
          onReturn={async (productId, currentQty, quantity, notes) => {
            const { error } = await applyReturn(productId, currentQty, quantity, notes);
            if (!error) fetchProducts();
            return { error };
          }}
        />
      )}

      {bulkOpen && (
        <BulkAddProductsModal
          onConfirm={addProductsBulk}
          onClose={() => setBulkOpen(false)}
        />
      )}

      {stockTarget && (
        <StockModal
          product={stockTarget.product}
          initialType={stockTarget.type}
          onConfirm={handleStockDone}
          onClose={() => setStockTarget(null)}
        />
      )}

      {editTarget && (
        <AddProductModal
          product={editTarget === 'new' ? undefined : editTarget}
          onConfirm={async (data) => {
            if (editTarget === 'new') return addProduct(data);
            return updateProduct((editTarget as Product).id, data);
          }}
          onDelete={
            editTarget !== 'new'
              ? async () => { await deleteProduct((editTarget as Product).id); }
              : undefined
          }
          onClose={() => setEditTarget(null)}
        />
      )}
    </div>
  );
}
