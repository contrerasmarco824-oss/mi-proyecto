import { useState, useRef } from 'react';
import { Search, UserPlus, User, Phone, CreditCard, ArrowRight, CheckCircle, Loader2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Client } from '../types';

interface ClientesTabProps {
  onClientSelected: (client: Client) => void;
}

type Screen = 'search' | 'create';

export function ClientesTab({ onClientSelected }: ClientesTabProps) {
  const [screen, setScreen] = useState<Screen>('search');
  const [cedula, setCedula] = useState('');
  const [found, setFound] = useState<Client | null>(null);
  const [searching, setSearching] = useState(false);
  const [notFound, setNotFound] = useState(false);

  // create form
  const [formName, setFormName] = useState('');
  const [formCedula, setFormCedula] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const cedulaRef = useRef<HTMLInputElement>(null);

  const searchByCedula = async (val: string) => {
    const q = val.trim();
    setCedula(q);
    setFound(null);
    setNotFound(false);
    if (q.length < 3) return;
    setSearching(true);
    const { data } = await supabase
      .from('clients')
      .select('*')
      .eq('cedula', q)
      .maybeSingle();
    setSearching(false);
    if (data) {
      setFound(data);
      setNotFound(false);
    } else {
      setNotFound(true);
    }
  };

  const openCreate = () => {
    setFormCedula(cedula);
    setFormName('');
    setFormPhone('');
    setSaveError('');
    setScreen('create');
  };

  const handleSave = async () => {
    if (!formName.trim() || !formCedula.trim()) {
      setSaveError('Nombre y cédula son obligatorios.');
      return;
    }
    setSaving(true);
    setSaveError('');
    const { data, error } = await supabase
      .from('clients')
      .insert([{ name: formName.trim(), cedula: formCedula.trim(), phone: formPhone.trim() }])
      .select()
      .single();
    setSaving(false);
    if (error) {
      setSaveError(error.code === '23505' ? 'Ya existe un cliente con esa cédula.' : error.message);
      return;
    }
    onClientSelected(data);
  };

  if (screen === 'create') {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
          <img src="/logo.jpeg" alt="Logo" className="w-12 h-12 rounded-xl object-cover shadow" />
          <div>
            <h2 className="font-bold text-slate-800 text-base leading-tight">Nuevo Cliente</h2>
            <p className="text-slate-400 text-xs">Agro Insumos Rangos</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-sky-600" />
            <span className="text-sm font-semibold text-slate-700">Registrar cliente</span>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Nombre completo *</label>
              <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-sky-400 transition">
                <User className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ej: Juan Carlos Pérez"
                  className="flex-1 outline-none text-sm placeholder-slate-400"
                  autoFocus
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Cédula *</label>
              <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-sky-400 transition">
                <CreditCard className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={formCedula}
                  onChange={(e) => setFormCedula(e.target.value)}
                  placeholder="Número de cédula"
                  className="flex-1 outline-none text-sm placeholder-slate-400 font-mono"
                  inputMode="numeric"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Número celular</label>
              <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-sky-400 transition">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="tel"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="Ej: 3001234567"
                  className="flex-1 outline-none text-sm placeholder-slate-400 font-mono"
                  inputMode="numeric"
                />
              </div>
            </div>

            {saveError && (
              <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{saveError}</p>
            )}
          </div>
          <div className="px-4 pb-4 flex gap-3">
            <button
              onClick={() => setScreen('search')}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !formName.trim() || !formCedula.trim()}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              {saving ? 'Guardando...' : 'Guardar y continuar'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <img src="/logo.jpeg" alt="Logo" className="w-12 h-12 rounded-xl object-cover shadow" />
        <div>
          <h2 className="font-bold text-slate-800 text-base leading-tight">Caja</h2>
          <p className="text-slate-400 text-xs">Agro Insumos Rangos</p>
        </div>
      </div>

      {/* Search by cedula */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
          <User className="w-4 h-4 text-sky-600" />
          <span className="text-sm font-semibold text-slate-700">Buscar cliente por cédula</span>
        </div>
        <div className="p-4">
          <div className={`flex items-center gap-2 border-2 rounded-xl px-3 py-2.5 transition ${
            notFound && cedula ? 'border-red-300' : 'border-slate-200 focus-within:border-sky-400'
          }`}>
            <CreditCard className="w-5 h-5 text-slate-400 shrink-0" />
            <input
              ref={cedulaRef}
              type="text"
              value={cedula}
              onChange={(e) => searchByCedula(e.target.value)}
              placeholder="Ingresa el número de cédula..."
              className="flex-1 outline-none text-sm placeholder-slate-400 font-mono"
              inputMode="numeric"
              autoFocus
            />
            {searching && <Loader2 className="w-4 h-4 animate-spin text-sky-500 shrink-0" />}
            {cedula && !searching && (
              <button
                onClick={() => { setCedula(''); setFound(null); setNotFound(false); cedulaRef.current?.focus(); }}
                className="text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Found client */}
        {found && (
          <div className="mx-4 mb-4 rounded-xl border border-emerald-200 bg-emerald-50 overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2 border-b border-emerald-200 bg-emerald-100">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-700">Cliente encontrado</span>
            </div>
            <div className="px-4 py-3 space-y-1.5">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-sm font-semibold text-slate-800">{found.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-sm text-slate-600 font-mono">{found.cedula}</span>
              </div>
              {found.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-sm text-slate-600 font-mono">{found.phone}</span>
                </div>
              )}
            </div>
            <div className="px-4 pb-4">
              <button
                onClick={() => onClientSelected(found)}
                className="w-full py-3 rounded-xl font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 transition flex items-center justify-center gap-2 shadow-sm"
              >
                Siguiente — Crear ticket
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Not found */}
        {notFound && cedula && !found && !searching && (
          <div className="mx-4 mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
            <p className="text-sm text-amber-700 font-medium text-center">
              No se encontro ningun cliente con cedula <span className="font-mono font-bold">{cedula}</span>
            </p>
            <button
              onClick={openCreate}
              className="w-full py-2.5 rounded-xl font-semibold text-white bg-sky-600 hover:bg-sky-700 transition flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              Registrar cliente nuevo
            </button>
          </div>
        )}
      </div>

      {/* Quick register hint */}
      {!cedula && (
        <button
          onClick={openCreate}
          className="w-full py-3 rounded-xl border-2 border-dashed border-slate-200 text-slate-400 hover:border-sky-300 hover:text-sky-600 transition text-sm font-medium flex items-center justify-center gap-2"
        >
          <UserPlus className="w-4 h-4" />
          Registrar cliente nuevo directamente
        </button>
      )}
    </div>
  );
}
