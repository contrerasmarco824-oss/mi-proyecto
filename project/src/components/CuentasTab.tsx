import { useState, useEffect, useCallback } from 'react';
import { Users, Eye, EyeOff, Plus, Trash2, Save, X, ShieldCheck, CircleUser as UserCircle, KeyRound, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AppUser {
  id: string;
  username: string;
  email: string;
  password: string;
  role: 'admin' | 'caja';
  created_at?: string;
}

async function rpc<T = unknown>(fn: string, params: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, params);
  if (error) throw new Error(error.message);
  return data as T;
}

export function CuentasTab() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPw, setShowPw] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<Record<string, Partial<AppUser>>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({ username: '', password: '', role: 'caja' as 'admin' | 'caja' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const users = await rpc<AppUser[]>('list_app_users', {});
      setUsers(users ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const togglePw = (id: string) => setShowPw((p) => ({ ...p, [id]: !p[id] }));

  const handleEditChange = (id: string, field: keyof AppUser, value: string) => {
    setEditing((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  };

  const handleSave = async (u: AppUser) => {
    const edit = editing[u.id];
    if (!edit) return;
    setSaving(u.id);
    setError('');
    try {
      await rpc('update_app_user', {
        p_id: u.id,
        p_username: edit.username ?? null,
        p_password: edit.password ?? null,
        p_role: edit.role ?? null,
      });
      setEditing((prev) => {
        const copy = { ...prev };
        delete copy[u.id];
        return copy;
      });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al guardar');
    } finally {
      setSaving(null);
    }
  };

  const handleDelete = async (u: AppUser) => {
    if (!confirm(`¿Eliminar la cuenta de ${u.username}? Esta acción no se puede deshacer.`)) return;
    setSaving(u.id);
    setError('');
    try {
      await rpc('delete_app_user', { p_id: u.id });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al eliminar');
    } finally {
      setSaving(null);
    }
  };

  const handleCreate = async () => {
    if (!newUser.username || !newUser.password) {
      setError('Completa todos los campos');
      return;
    }
    setSaving('new');
    setError('');
    try {
      await rpc('create_app_user', {
        p_username: newUser.username,
        p_email: null,
        p_password: newUser.password,
        p_role: newUser.role,
      });
      setNewUser({ username: '', password: '', role: 'caja' });
      setCreating(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al crear');
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-2xl p-5 shadow-lg text-white">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold">Configuración de Cuentas</h2>
            <p className="text-xs text-slate-300">Gestiona usuarios, claves y roles del sistema</p>
          </div>
          <button
            onClick={load}
            className="ml-auto w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
            aria-label="Recargar"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {users.map((u) => {
            const edit = editing[u.id];
            const isEditing = !!edit;
            const pwVisible = showPw[u.id];
            const displayPw = edit?.password ?? u.password;
            const displayUsername = edit?.username ?? u.username;
            const displayRole = edit?.role ?? u.role;

            return (
              <div key={u.id} className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4">
                <div className="flex items-start gap-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    u.role === 'admin' ? 'bg-amber-100 text-amber-700' : 'bg-sky-100 text-sky-700'
                  }`}>
                    <UserCircle className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <span className="font-semibold text-slate-800 text-sm">{u.email}</span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        displayRole === 'admin' ? 'bg-amber-100 text-amber-700' : 'bg-sky-100 text-sky-700'
                      }`}>
                        {displayRole}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">Usuario de login</p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1">
                      <UserCircle className="w-3 h-3" /> Nombre de usuario
                    </span>
                    <input
                      type="text"
                      value={displayUsername}
                      disabled={!isEditing}
                      onChange={(e) => handleEditChange(u.id, 'username', e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-lg border-2 border-slate-200 bg-slate-50 disabled:text-slate-700 focus:border-sky-400 focus:bg-white outline-none text-sm font-mono"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1">
                      <KeyRound className="w-3 h-3" /> Clave
                    </span>
                    <div className="mt-1 relative">
                      <input
                        type={pwVisible ? 'text' : 'password'}
                        value={displayPw}
                        disabled={!isEditing}
                        onChange={(e) => handleEditChange(u.id, 'password', e.target.value)}
                        className="w-full pr-10 pl-3 py-2 rounded-lg border-2 border-slate-200 bg-slate-50 disabled:text-slate-700 focus:border-sky-400 focus:bg-white outline-none text-sm font-mono tracking-wider"
                      />
                      <button
                        type="button"
                        onClick={() => togglePw(u.id)}
                        className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-600"
                      >
                        {pwVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </label>

                  {isEditing && (
                    <label className="block sm:col-span-2">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Rol</span>
                      <select
                        value={displayRole}
                        onChange={(e) => handleEditChange(u.id, 'role', e.target.value)}
                        className="mt-1 w-full px-3 py-2 rounded-lg border-2 border-slate-200 bg-white focus:border-sky-400 outline-none text-sm"
                      >
                        <option value="caja">Caja</option>
                        <option value="admin">Administrador</option>
                      </select>
                    </label>
                  )}
                </div>

                <div className="mt-4 flex gap-2 flex-wrap">
                  {!isEditing ? (
                    <>
                      <button
                        onClick={() => setEditing((p) => ({ ...p, [u.id]: {} }))}
                        className="flex-1 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium transition"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(u)}
                        disabled={saving === u.id}
                        className="py-2 px-3 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-sm font-medium transition flex items-center gap-1 disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" /> Eliminar
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => handleSave(u)}
                        disabled={saving === u.id}
                        className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition flex items-center justify-center gap-1 disabled:opacity-50"
                      >
                        <Save className="w-4 h-4" /> {saving === u.id ? 'Guardando...' : 'Guardar'}
                      </button>
                      <button
                        onClick={() => setEditing((prev) => { const c = { ...prev }; delete c[u.id]; return c; })}
                        className="py-2 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium transition flex items-center gap-1"
                      >
                        <X className="w-4 h-4" /> Cancelar
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!creating ? (
        <button
          onClick={() => setCreating(true)}
          className="w-full py-3 rounded-xl bg-white border-2 border-dashed border-slate-300 hover:border-sky-400 hover:bg-sky-50 text-slate-600 hover:text-sky-700 font-medium text-sm transition flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" /> Crear nuevo usuario
        </button>
      ) : (
        <div className="bg-white border-2 border-sky-300 rounded-2xl shadow-sm p-4">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-sky-600" />
            <h3 className="font-bold text-slate-800 text-sm">Nuevo usuario</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Usuario</span>
              <input
                type="text"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value.toLowerCase() })}
                placeholder="juan"
                className="mt-1 w-full px-3 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-400 outline-none text-sm"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Clave</span>
              <input
                type="text"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="mín. 4 caracteres"
                className="mt-1 w-full px-3 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-400 outline-none text-sm font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Rol</span>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value as 'admin' | 'caja' })}
                className="mt-1 w-full px-3 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-400 outline-none text-sm"
              >
                <option value="caja">Caja</option>
                <option value="admin">Administrador</option>
              </select>
            </label>
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={handleCreate}
              disabled={saving === 'new'}
              className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm transition disabled:opacity-50"
            >
              {saving === 'new' ? 'Creando...' : 'Crear usuario'}
            </button>
            <button
              onClick={() => { setCreating(false); setNewUser({ username: '', password: '', role: 'caja' }); }}
              className="py-2 px-4 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-sm transition"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
