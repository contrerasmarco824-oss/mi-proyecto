import { useRef, useState } from 'react';
import { Search, X, Barcode } from 'lucide-react';
import { Product } from '../types';

interface SearchBarProps {
  onSearch: (query: string) => Product | null;
  onSelect: (product: Product, query: string) => void;
  placeholder?: string;
}

export function SearchBar({ onSearch, onSelect, placeholder }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [notFound, setNotFound] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (value: string) => {
    setQuery(value);
    setNotFound(false);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim()) return;
    const product = onSearch(query);
    if (product) {
      onSelect(product, query);
      setQuery('');
      setNotFound(false);
    } else {
      setNotFound(true);
    }
    inputRef.current?.focus();
  };

  const handleClear = () => {
    setQuery('');
    setNotFound(false);
    inputRef.current?.focus();
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="relative flex items-center">
        <div className="absolute left-3 text-slate-400">
          {query ? <Barcode className="w-5 h-5" /> : <Search className="w-5 h-5" />}
        </div>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={placeholder || 'Buscar por nombre o código de barras...'}
          className={`w-full pl-10 pr-20 py-3 rounded-xl border-2 text-sm transition-colors outline-none
            ${notFound
              ? 'border-red-400 bg-red-50 focus:border-red-500'
              : 'border-slate-200 bg-white focus:border-sky-400'
            }`}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <div className="absolute right-2 flex gap-1">
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            className="px-3 py-1.5 bg-sky-600 text-white rounded-lg text-xs font-semibold hover:bg-sky-700 active:bg-sky-800 transition-colors"
          >
            Ir
          </button>
        </div>
      </div>
      {notFound && (
        <p className="mt-1.5 text-xs text-red-500 pl-1">
          No se encontro ningun producto con ese nombre o codigo.
        </p>
      )}
    </form>
  );
}
