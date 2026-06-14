import { useEffect, useState } from 'react';
import {
  Landmark, CreditCard, User, Hash, Plus, Pencil, Trash2, Check, X,
  Loader2, Smartphone, Copy, CheckCircle, FileText,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface BankAccount {
  id: string;
  bank_name: string;
  account_number: string;
  cedula: string;
  holder_name: string;
}

interface Props {
  canEdit: boolean;
}

const PAGO_MOVIL_NUMBER = '04120636604';

export function BancoTab({ canEdit }: Props) {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<BankAccount | null>(null);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchAccounts = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('bank_accounts')
      .select('*')
      .order('created_at', { ascending: true });
    setAccounts((data as BankAccount[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchAccounts(); }, []);

  const handleSave = async (form: Omit<BankAccount, 'id'>, id: string | null) => {
    if (id) {
      await supabase.from('bank_accounts').update({
        bank_name: form.bank_name.trim(),
        account_number: form.account_number.trim(),
        cedula: form.cedula.trim(),
        holder_name: form.holder_name.trim(),
        updated_at: new Date().toISOString(),
      }).eq('id', id);
    } else {
      await supabase.from('bank_accounts').insert([{
        bank_name: form.bank_name.trim(),
        account_number: form.account_number.trim(),
        cedula: form.cedula.trim(),
        holder_name: form.holder_name.trim(),
      }]);
    }
    setEditing(null);
    setCreating(false);
    fetchAccounts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta cuenta?')) return;
    await supabase.from('bank_accounts').delete().eq('id', id);
    fetchAccounts();
  };

  const copyPagoMovil = async () => {
    try {
      await navigator.clipboard.writeText(PAGO_MOVIL_NUMBER);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // noop
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 flex items-center justify-center shadow">
          <Landmark className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1">
          <h2 className="font-bold text-slate-800 text-base leading-tight">Cuentas Bancarias</h2>
          <p className="text-slate-400 text-xs">
            {canEdit ? 'Administra los datos bancarios' : 'Datos bancarios registrados'}
          </p>
        </div>
        {canEdit && !creating && !editing && (
          <button
            onClick={() => setCreating(true)}
            className="w-10 h-10 rounded-full bg-sky-600 hover:bg-sky-700 text-white flex items-center justify-center shadow transition hover:scale-105"
            aria-label="Agregar cuenta"
          >
            <Plus className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-10 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Cargando...</span>
        </div>
      )}

      {/* Create form */}
      {creating && (
        <BankForm
          initial={null}
          onCancel={() => setCreating(false)}
          onSave={(form) => handleSave(form, null)}
        />
      )}

      {/* Accounts */}
      {!loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {accounts.map((acc) =>
            editing?.id === acc.id ? (
              <BankForm
                key={acc.id}
                initial={acc}
                onCancel={() => setEditing(null)}
                onSave={(form) => handleSave(form, acc.id)}
              />
            ) : (
              <BankCard
                key={acc.id}
                account={acc}
                canEdit={canEdit}
                onEdit={() => setEditing(acc)}
                onDelete={() => handleDelete(acc.id)}
              />
            )
          )}
        </div>
      )}

      {!loading && accounts.length === 0 && !creating && (
        <div className="flex flex-col items-center justify-center py-10 text-slate-300 gap-3 bg-white rounded-2xl border border-slate-100">
          <Landmark className="w-12 h-12 opacity-40" />
          <p className="text-sm font-medium text-slate-400">Sin cuentas registradas</p>
          {canEdit && (
            <button
              onClick={() => setCreating(true)}
              className="mt-1 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />Agregar primera cuenta
            </button>
          )}
        </div>
      )}

      {/* Pago móvil section */}
      <div className="mt-2 bg-gradient-to-br from-emerald-50 to-sky-50 border border-emerald-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-600 to-sky-600 flex items-center justify-center shadow">
            <Smartphone className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-base leading-tight">Pago Móvil</h3>
            <p className="text-xs text-slate-500">Transferencia inmediata</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-start gap-2 mb-3">
            <FileText className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="text-sm text-slate-700 leading-relaxed">
              Todos los bancos mencionados aplica, solo agregar el siguiente número:
            </p>
          </div>

          <div className="flex items-center justify-between bg-slate-900 rounded-lg px-4 py-3">
            <span className="font-mono text-lg font-bold text-white tracking-wider">
              {PAGO_MOVIL_NUMBER}
            </span>
            <button
              onClick={copyPagoMovil}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                copied ? 'bg-emerald-500 text-white' : 'bg-white text-slate-900 hover:bg-slate-100'
              }`}
            >
              {copied ? (
                <><CheckCircle className="w-3.5 h-3.5" />Copiado</>
              ) : (
                <><Copy className="w-3.5 h-3.5" />Copiar</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function BankCard({
  account, canEdit, onEdit, onDelete,
}: {
  account: BankAccount;
  canEdit: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition">
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 px-4 py-3 text-white flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <Landmark className="w-4 h-4 shrink-0" />
          <span className="font-bold text-sm truncate">
            {account.bank_name || 'Sin nombre'}
          </span>
        </div>
        {canEdit && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={onEdit}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
              aria-label="Editar"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onDelete}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-red-500 flex items-center justify-center transition"
              aria-label="Eliminar"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="p-4 space-y-3">
        <Field icon={<CreditCard className="w-3.5 h-3.5 text-sky-600" />} label="Número de cuenta" value={account.account_number} mono />
        <Field icon={<Hash className="w-3.5 h-3.5 text-amber-600" />} label="Cédula" value={account.cedula} mono />
        <Field icon={<User className="w-3.5 h-3.5 text-emerald-600" />} label="Titular" value={account.holder_name} />
      </div>
    </div>
  );
}

function Field({
  icon, label, value, mono = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-0.5">
        {icon}
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">{label}</span>
      </div>
      <p className={`text-sm text-slate-800 break-all ${mono ? 'font-mono font-semibold' : 'font-medium'}`}>
        {value || <span className="text-slate-300 italic font-normal">Sin datos</span>}
      </p>
    </div>
  );
}

function BankForm({
  initial, onSave, onCancel,
}: {
  initial: BankAccount | null;
  onSave: (form: Omit<BankAccount, 'id'>) => void | Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    bank_name: initial?.bank_name ?? '',
    account_number: initial?.account_number ?? '',
    cedula: initial?.cedula ?? '',
    holder_name: initial?.holder_name ?? '',
  });
  const [saving, setSaving] = useState(false);

  const update = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-sky-300 shadow-md overflow-hidden">
      <div className="bg-sky-50 px-4 py-2.5 flex items-center justify-between border-b border-sky-100">
        <span className="text-sm font-bold text-sky-700">
          {initial ? 'Editar cuenta' : 'Nueva cuenta'}
        </span>
        <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="p-4 space-y-3">
        <FormField label="Nombre del banco" icon={<Landmark className="w-3.5 h-3.5 text-slate-500" />}>
          <input
            type="text"
            value={form.bank_name}
            onChange={(e) => update('bank_name', e.target.value)}
            placeholder="Ej. Banco Mercantil"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-sky-400"
            autoFocus
          />
        </FormField>
        <FormField label="Número de cuenta" icon={<CreditCard className="w-3.5 h-3.5 text-slate-500" />}>
          <input
            type="text"
            value={form.account_number}
            onChange={(e) => update('account_number', e.target.value)}
            placeholder="0000 0000 0000 0000 0000"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-sky-400 font-mono"
          />
        </FormField>
        <FormField label="Cédula" icon={<Hash className="w-3.5 h-3.5 text-slate-500" />}>
          <input
            type="text"
            value={form.cedula}
            onChange={(e) => update('cedula', e.target.value)}
            placeholder="V-12345678"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-sky-400 font-mono"
          />
        </FormField>
        <FormField label="Titular" icon={<User className="w-3.5 h-3.5 text-slate-500" />}>
          <input
            type="text"
            value={form.holder_name}
            onChange={(e) => update('holder_name', e.target.value)}
            placeholder="Nombre y apellido"
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-sky-400"
          />
        </FormField>

        <div className="flex gap-2 pt-1">
          <button
            onClick={onCancel}
            disabled={saving}
            className="flex-1 py-2 rounded-lg text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
          >
            Cancelar
          </button>
          <button
            onClick={submit}
            disabled={saving}
            className="flex-1 py-2 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 transition flex items-center justify-center gap-1.5"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}

function FormField({
  label, icon, children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-xs font-semibold text-slate-600">{label}</span>
      </div>
      {children}
    </label>
  );
}
