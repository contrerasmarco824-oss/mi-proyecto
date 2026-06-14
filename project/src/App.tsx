import { useState, useCallback, useRef, useEffect } from 'react';
import { Plus, Package, History, ShoppingCart, PackagePlus, BarChart2, Store, Briefcase, Landmark, Settings, Layers } from 'lucide-react';
import { Header } from './components/Header';
import { SearchBar } from './components/SearchBar';
import { ProductList } from './components/ProductList';
import { StockModal } from './components/StockModal';
import { AddProductModal } from './components/AddProductModal';
import { BulkAddProductsModal } from './components/BulkAddProductsModal';
import { HistoryTabs } from './components/HistoryTabs';
import { LoginScreen } from './components/LoginScreen';
import { CajaTab } from './components/CajaTab';
import { AnadirTab } from './components/AnadirTab';
import { GraficaTab } from './components/GraficaTab';
import { ClientesTab } from './components/ClientesTab';
import { MayoristaTab } from './components/MayoristaTab';
import { BancoTab } from './components/BancoTab';
import { CuentasTab } from './components/CuentasTab';
import { ExchangeRatesBar } from './components/ExchangeRatesBar';
import { useInactivityLogout } from './hooks/useInactivityLogout';
import { useProducts } from './hooks/useProducts';
import { useMovements } from './hooks/useMovements';
import { Product, StockMovementData, Client } from './types';
import { supabase } from './lib/supabase';

type Tab = 'mayorista' | 'caja' | 'products' | 'history' | 'restar' | 'anadir' | 'grafica' | 'banco' | 'cuentas';
type Role = 'admin' | 'caja';

export default function App() {
  const [role, setRole] = useState<Role | null>(null);
  const [currentUsername, setCurrentUsername] = useState<string>('');
  const [tab, setTab] = useState<Tab>('caja');
  const [activeClient, setActiveClient] = useState<Client | null>(null);
  const [filterText, setFilterText] = useState('');
  const [stockTarget, setStockTarget] = useState<{ product: Product; type: 'in' | 'out' } | null>(null);
  const [editTarget, setEditTarget] = useState<Product | 'new' | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mainRef = useRef<HTMLDivElement>(null);

  const isAdmin = role === 'admin';
  const isMarco = currentUsername === 'marco';
  const username = currentUsername ? currentUsername.charAt(0).toUpperCase() + currentUsername.slice(1) : '';
  const [mayoristaUnlocked, setMayoristaUnlocked] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem('mayorista_auth') === 'true') setMayoristaUnlocked(true);

    const loadRole = async (userId: string | null) => {
      if (!userId) { setRole(null); setCurrentUsername(''); setAuthReady(true); return; }
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();
      if (data?.role === 'admin' || data?.role === 'caja') {
        setRole(data.role as Role);
        const { data: au } = await supabase
          .from('app_users')
          .select('username')
          .eq('id', userId)
          .maybeSingle();
        setCurrentUsername((au?.username ?? '').toLowerCase());
      } else {
        await supabase.auth.signOut();
        setRole(null);
        setCurrentUsername('');
      }
      setAuthReady(true);
    };

    supabase.auth.getSession().then(({ data }) => {
      loadRole(data.session?.user.id ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        await loadRole(session?.user.id ?? null);
      })();
    });

    return () => { sub.subscription.unsubscribe(); };
  }, []);

  const {
    products,
    loading: loadingProducts,
    fetchProducts,
    addProduct,
    addProductsBulk,
    updateProduct,
    deleteProduct,
    applyMovement,
    searchProduct,
  } = useProducts();

  const { movements, loading: loadingMovements, fetchMovements, applyReturn } = useMovements();

  const handleRefresh = useCallback(() => {
    fetchProducts();
    fetchMovements();
  }, [fetchProducts, fetchMovements]);

  const triggerHighlight = (id: string) => {
    setHighlightId(id);
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    highlightTimer.current = setTimeout(() => setHighlightId(null), 2500);
  };

  const handleSearchSelect = (product: Product, searchQuery: string) => {
    setFilterText(searchQuery);
    triggerHighlight(product.id);
    setTab('products');
    setTimeout(() => {
      mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => {
        const el = document.getElementById(`product-${product.id}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
    }, 100);
  };

  const handleStockDone = async (data: StockMovementData) => {
    if (!stockTarget) return;
    const { error } = await applyMovement(stockTarget.product, data);
    if (!error) {
      fetchMovements();
      setStockTarget(null);
    } else {
      alert(error);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    sessionStorage.removeItem('mayorista_auth');
    setMayoristaUnlocked(false);
    setRole(null);
  };

  const [inactivityWarn, setInactivityWarn] = useState(false);
  const [warnCountdown, setWarnCountdown] = useState(15);

  useInactivityLogout({
    onTimeout: () => { setInactivityWarn(false); handleLogout(); },
    onWarn: () => { setWarnCountdown(15); setInactivityWarn(true); },
    onCancelWarn: () => setInactivityWarn(false),
    enabled: role !== null,
    timeoutMs: 60_000,
    warningMs: 15_000,
  });

  useEffect(() => {
    if (!inactivityWarn) return;
    const id = setInterval(() => {
      setWarnCountdown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [inactivityWarn]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!role) {
    return (
      <LoginScreen
        onLogin={() => {
          setTab('caja');
        }}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col">
      <Header
        onRefresh={handleRefresh}
        loading={loadingProducts}
        onLogout={handleLogout}
        dark={tab === 'mayorista' && mayoristaUnlocked}
      />

      <main
        ref={mainRef}
        className="flex-1 max-w-2xl w-full mx-auto px-3 sm:px-4 pt-3 sm:pt-4 overflow-y-auto safe-left safe-right"
        style={{ paddingBottom: 'calc(4.5rem + env(safe-area-inset-bottom))' }}
      >
        {tab === 'products' && (
          <>
            <div className="mb-4 sticky top-0 bg-slate-50 pt-2 pb-3 z-20">
              <SearchBar onSearch={searchProduct} onSelect={handleSearchSelect} />
            </div>
            <ProductList
              products={products}
              loading={loadingProducts}
              filter={filterText}
              highlightId={highlightId}
              readonly={true}
              onAdd={(p) => setStockTarget({ product: p, type: 'in' })}
              onSubtract={(p) => setStockTarget({ product: p, type: 'out' })}
              onDetails={(p) => setEditTarget(p)}
              onClearFilter={() => setFilterText('')}
            />
          </>
        )}

        {tab === 'history' && isAdmin && (
          <HistoryTabs
            variant="main"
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

        {tab === 'caja' && (
          <ClientesTab
            onClientSelected={(client) => {
              setActiveClient(client);
              setTab('restar');
            }}
          />
        )}

        {tab === 'restar' && (
          <CajaTab
            products={products}
            onSaleConfirmed={handleRefresh}
            client={activeClient}
            seller={username}
          />
        )}

        {tab === 'grafica' && isAdmin && <GraficaTab />}

        {tab === 'anadir' && isAdmin && (
          <AnadirTab products={products} onStockAdded={handleRefresh} />
        )}

        {tab === 'mayorista' && isMarco && (
          <MayoristaTab
            seller={username}
            onUnlockedChange={setMayoristaUnlocked}
          />
        )}

        {tab === 'banco' && (
          <BancoTab canEdit={isAdmin} />
        )}

        {tab === 'cuentas' && isAdmin && (
          <CuentasTab />
        )}
      </main>

      <nav
        className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 shadow-lg z-30 safe-bottom safe-left safe-right"
      >
        <div className="max-w-2xl mx-auto flex overflow-x-auto no-scrollbar snap-x-nav">
          {isMarco && (
            <button
              onClick={() => setTab('mayorista')}
              className={`flex-shrink-0 min-w-[56px] sm:min-w-[72px] sm:flex-1 flex flex-col items-center gap-0.5 sm:gap-1 py-2 sm:py-3 px-1 transition-colors text-xs font-medium ${
                tab === 'mayorista' ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Briefcase className="w-5 h-5" />
              Mayorista
            </button>
          )}
          <button
            onClick={() => setTab('caja')}
            className={`flex-shrink-0 min-w-[56px] sm:min-w-[72px] sm:flex-1 flex flex-col items-center gap-0.5 sm:gap-1 py-2 sm:py-3 px-1 transition-colors text-xs font-medium ${
              tab === 'caja' ? 'text-sky-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Store className="w-5 h-5" />
            Caja
          </button>

          <button
            onClick={() => setTab('products')}
            className={`flex-shrink-0 min-w-[56px] sm:min-w-[72px] sm:flex-1 flex flex-col items-center gap-0.5 sm:gap-1 py-2 sm:py-3 px-1 transition-colors text-xs font-medium ${
              tab === 'products' ? 'text-sky-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Package className="w-5 h-5" />
            Inventario
          </button>

          <button
            onClick={() => setTab('restar')}
            className={`flex-shrink-0 min-w-[56px] sm:min-w-[72px] sm:flex-1 flex flex-col items-center gap-0.5 sm:gap-1 py-2 sm:py-3 px-1 transition-colors text-xs font-medium ${
              tab === 'restar' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <ShoppingCart className="w-5 h-5" />
            Restar
          </button>

          <button
            onClick={() => setTab('banco')}
            className={`flex-shrink-0 min-w-[56px] sm:min-w-[72px] sm:flex-1 flex flex-col items-center gap-0.5 sm:gap-1 py-2 sm:py-3 px-1 transition-colors text-xs font-medium ${
              tab === 'banco' ? 'text-sky-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Landmark className="w-5 h-5" />
            Banco
          </button>

          {isAdmin && (
            <button
              onClick={() => setTab('anadir')}
              className={`flex-shrink-0 min-w-[56px] sm:min-w-[72px] sm:flex-1 flex flex-col items-center gap-0.5 sm:gap-1 py-2 sm:py-3 px-1 transition-colors text-xs font-medium ${
                tab === 'anadir' ? 'text-sky-600' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <PackagePlus className="w-5 h-5" />
              Añadir
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => setTab('grafica')}
              className={`flex-shrink-0 min-w-[56px] sm:min-w-[72px] sm:flex-1 flex flex-col items-center gap-0.5 sm:gap-1 py-2 sm:py-3 px-1 transition-colors text-xs font-medium ${
                tab === 'grafica' ? 'text-sky-600' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <BarChart2 className="w-5 h-5" />
              Gráfica
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => setTab('history')}
              className={`flex-shrink-0 min-w-[56px] sm:min-w-[72px] sm:flex-1 flex flex-col items-center gap-0.5 sm:gap-1 py-2 sm:py-3 px-1 transition-colors text-xs font-medium ${
                tab === 'history' ? 'text-sky-600' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <History className="w-5 h-5" />
              Historial
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => setTab('cuentas')}
              className={`flex-shrink-0 min-w-[56px] sm:min-w-[72px] sm:flex-1 flex flex-col items-center gap-0.5 sm:gap-1 py-2 sm:py-3 px-1 transition-colors text-xs font-medium ${
                tab === 'cuentas' ? 'text-amber-600' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Settings className="w-5 h-5" />
              Cuentas
            </button>
          )}
        </div>
      </nav>

      {isAdmin && tab === 'products' && (
        <>
          <button
            onClick={() => setBulkOpen(true)}
            className="fixed right-4 w-12 h-12 rounded-full bg-white hover:bg-slate-50 text-sky-700 border-2 border-sky-200 shadow-lg flex items-center justify-center transition-all z-30 hover:scale-105 active:scale-95"
            style={{ bottom: 'calc(9rem + env(safe-area-inset-bottom))' }}
            aria-label="Carga masiva de productos"
            title="Carga masiva"
          >
            <Layers className="w-5 h-5" />
          </button>
          <button
            onClick={() => setEditTarget('new')}
            className="fixed right-4 w-14 h-14 rounded-full bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white shadow-xl shadow-sky-200 flex items-center justify-center transition-all z-30 hover:scale-105 active:scale-95"
            style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
            aria-label="Agregar producto"
          >
            <Plus className="w-7 h-7" />
          </button>
        </>
      )}

      {stockTarget && isAdmin && (
        <StockModal
          product={stockTarget.product}
          initialType={stockTarget.type}
          onConfirm={handleStockDone}
          onClose={() => setStockTarget(null)}
        />
      )}

      {editTarget && isAdmin && (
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

      {bulkOpen && isAdmin && (
        <BulkAddProductsModal
          onConfirm={addProductsBulk}
          onClose={() => setBulkOpen(false)}
        />
      )}

      <ExchangeRatesBar />

      {inactivityWarn && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-slate-200">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-11 h-11 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <span className="text-amber-600 text-xl font-bold">!</span>
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Sesión por expirar</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Por inactividad, tu sesión se cerrará en <span className="font-bold text-amber-700">{warnCountdown}s</span>.
                </p>
              </div>
            </div>
            <button
              onClick={() => setInactivityWarn(false)}
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-semibold transition-colors"
            >
              Seguir conectado
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
