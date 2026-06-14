import { useState } from 'react';
import { Lock, User, LogIn, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ExchangeRatesBar } from './ExchangeRatesBar';

interface LoginScreenProps {
  onLogin: () => void;
}

async function resolveEmail(usernameOrEmail: string): Promise<string | null> {
  const v = usernameOrEmail.trim().toLowerCase();
  if (!v) return null;
  if (v.includes('@')) return v;
  const { data } = await supabase
    .from('app_users_login')
    .select('email')
    .eq('username', v)
    .maybeSingle();
  return data?.email ?? null;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const email = await resolveEmail(username);

    if (!email) {
      setError('Usuario o clave incorrectos');
      setLoading(false);
      return;
    }

    const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (authErr) {
      setError('Usuario o clave incorrectos');
      return;
    }
    onLogin();
  };

  return (
    <div className="min-h-dvh bg-black flex items-center justify-center p-4 safe-top safe-bottom safe-left safe-right">
      <ExchangeRatesBar />
      <div className="w-full max-w-sm">
        <div className="animate-fade-in">
          <div className="text-center mb-8">
            <img
              src="/logo.jpeg"
              alt="Logo"
              className="w-32 h-32 mx-auto mb-4 drop-shadow-lg"
            />
            <h1 className="text-3xl font-bold text-white mb-2">Inventario Pro</h1>
            <p className="text-slate-400">Sistema de control de stock</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" autoComplete="off">
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-sky-500 rounded-lg blur opacity-0 group-hover:opacity-20 transition duration-500" />
              <div className="relative bg-slate-900 rounded-lg p-4 border border-slate-700 group-hover:border-slate-600 transition">
                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Usuario"
                    className="flex-1 bg-transparent text-white placeholder-slate-500 outline-none text-sm"
                    autoComplete="username"
                    disabled={loading}
                  />
                </div>
              </div>
            </div>

            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-sky-500 rounded-lg blur opacity-0 group-hover:opacity-20 transition duration-500" />
              <div className="relative bg-slate-900 rounded-lg p-4 border border-slate-700 group-hover:border-slate-600 transition">
                <div className="flex items-center gap-3">
                  <Lock className="w-5 h-5 text-slate-400 shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Clave"
                    className="flex-1 bg-transparent text-white placeholder-slate-500 outline-none text-sm"
                    autoComplete="current-password"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-300 transition"
                    disabled={loading}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-3 text-sm text-red-400 text-center animate-pulse">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !username || !password}
              className="w-full py-3.5 rounded-lg font-semibold text-white bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-700 hover:to-sky-700 active:from-emerald-800 active:to-sky-800 disabled:opacity-50 disabled:cursor-not-allowed transition duration-300 flex items-center justify-center gap-2 shadow-lg"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Verificando...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  Ingresar
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
