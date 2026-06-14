import { useState } from 'react';
import { Search, User, Phone, UserPlus, Loader2, X, CheckCircle, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { MayoristaClient } from '../types';

interface Props {
  onClientSelected: (client: MayoristaClient) => void;
}

export function MayoristaClientesTab({ onClientSelected }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MayoristaClient[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);

  const [creating, setCreating] = useState(false);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const runSearch = async (val: string) => {
    setQuery(val);
    setSearched(false);
    if (val.trim().length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const { data } = await supabase
      .from('mayorista_clients')
      .select('*')
      .ilike('name', `%${val.trim()}%`)
      .order('name')
      .limit(10);
    setResults(data || []);
    setSearching(false);
    setSearched(true);
  };

  const openCreate = () => {
    setFormName(query.trim());
    setFormPhone('');
    setSaveError('');
    setCreating(true);
  };

  const handleSave = async () => {
    setSaveError('');
    if (!formName.trim()) {
      setSaveError('El nombre es obligatorio.');
      return;
    }
    setSaving(true);
    const { data, error } = await supabase
      .from('mayorista_clients')
      .insert([{ name: formName.trim(), phone: formPhone.trim() }])
      .select()
      .maybeSingle();
    setSaving(false);
    if (error || !data) {
      setSaveError(error?.message ?? 'No se pudo guardar el cliente.');
      return;
    }
    setCreating(false);
    onClientSelected(data as MayoristaClient);
  };

  if (creating) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
          <img src="/logo.jpeg" alt="Logo" className="w-12 h-12 rounded-xl object-cover shadow" />
          <div>
            <h2 className="font-bold text-slate-800 text-base leading-tight">Nuevo Cliente Mayorista</h2>
            <p className="text-slate-400 text-xs">Registrar datos del cliente</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-4">
          <label className="block">
            <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 mb-1.5">
              <User className="w-3.5 h-3.5" />Nombre completo *
            </span>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Nombre del cliente"
              className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2.5 outline-none focus:border-sky-400 transition"
              autoFocus
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 mb-1.5">
              <Phone className="w-3.5 h-3.5" />Teléfono
            </span>
            <input
              type="text"
              value={formPhone}
              onChange={(e) => setFormPhone(e.target.value)}
              placeholder="(Opcional)"
              className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2.5 outline-none focus:border-sky-400 transition"
            />
          </label>

          {saveError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-2.5 text-xs text-red-600">
              {saveError}
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={() => setCreating(false)}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
              disabled={saving}
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !formName.trim()}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 transition flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              Guardar y continuar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <img src="/logo.jpeg" alt="Logo" className="w-12 h-12 rounded-xl object-cover shadow" />
        <div>
          <h2 className="font-bold text-slate-800 text-base leading-tight">Clientes Mayoristas</h2>
          <p className="text-slate-400 text-xs">Buscar por nombre</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <div className="flex items-center gap-2 bg-white rounded-xl border-2 border-slate-200 focus-within:border-sky-400 px-3 py-2.5 transition-colors">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => runSearch(e.target.value)}
            placeholder="Nombre del cliente..."
            className="flex-1 outline-none text-sm bg-transparent placeholder-slate-400"
            autoComplete="off"
            autoFocus
          />
          {query && (
            <button onClick={() => { setQuery(''); setResults([]); setSearched(false); }} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {searching && (
          <div className="mt-4 flex items-center justify-center gap-2 text-slate-400 text-sm py-4">
            <Loader2 className="w-4 h-4 animate-spin" />Buscando...
          </div>
        )}

        {!searching && searched && results.length === 0 && (
          <div className="mt-4 flex flex-col items-center gap-3 py-6">
            <p className="text-sm text-slate-500">No se encontraron clientes con "{query}"</p>
            <button
              onClick={openCreate}
              className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold flex items-center gap-2 transition"
            >
              <UserPlus className="w-4 h-4" />Registrar nuevo cliente
            </button>
          </div>
        )}

        {!searching && results.length > 0 && (
          <div className="mt-4 space-y-2">
            {results.map((c) => (
              <button
                key={c.id}
                onClick={() => onClientSelected(c)}
                className="w-full flex items-center justify-between gap-3 p-3 bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 rounded-xl transition text-left"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 truncate">{c.name}</p>
                  {c.phone && (
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3" />{c.phone}
                    </p>
                  )}
                </div>
                <ArrowRight className="w-4 h-4 text-sky-600 shrink-0" />
              </button>
            ))}
            <button
              onClick={openCreate}
              className="w-full mt-3 py-2.5 rounded-xl border-2 border-dashed border-slate-300 hover:border-sky-400 text-slate-500 hover:text-sky-600 text-sm font-medium flex items-center justify-center gap-2 transition"
            >
              <UserPlus className="w-4 h-4" />Registrar otro cliente
            </button>
          </div>
        )}

        {!searching && !searched && (
          <p className="mt-6 text-xs text-slate-400 text-center">
            Escribe al menos 2 letras del nombre para buscar
          </p>
        )}
      </div>
    </div>
  );
}
