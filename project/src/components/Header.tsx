import { Package, RefreshCw, LogOut } from 'lucide-react';

interface HeaderProps {
  onRefresh: () => void;
  loading: boolean;
  onLogout?: () => void;
  dark?: boolean;
}

export function Header({ onRefresh, loading, onLogout, dark = false }: HeaderProps) {
  const bg = dark ? 'bg-slate-900' : 'bg-sky-600';
  const hover = dark ? 'hover:bg-slate-700 active:bg-slate-800' : 'hover:bg-sky-500 active:bg-sky-700';
  const subtitle = dark ? 'text-slate-400' : 'text-sky-200';
  const title = dark ? 'Mayorista' : 'Agro Insumos Rangos';
  const sub = dark ? 'Control mayorista' : 'Control de inventario';
  return (
    <header className={`${bg} text-white shadow-lg sticky top-0 z-40 transition-colors duration-300 safe-top safe-left safe-right`}>
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <img src="/logo.jpeg" alt="Logo" className="w-8 h-8 rounded-full flex-shrink-0" />
          <div className="flex items-center gap-2 min-w-0">
            <Package className="w-5 h-5 hidden sm:block flex-shrink-0" />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold leading-tight truncate">{title}</h1>
              <p className={`${subtitle} text-[11px] sm:text-xs leading-tight truncate`}>{sub}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            className={`p-2 rounded-full ${hover} transition-colors`}
            aria-label="Actualizar"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {onLogout && (
            <button
              onClick={onLogout}
              className={`p-2 rounded-full ${hover} transition-colors`}
              aria-label="Cerrar sesión"
            >
              <LogOut className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
