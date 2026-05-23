import { useState, useEffect, useCallback } from 'react';
import { discountsAPI, programsAPI } from '../../services/api';
import { Tag, Plus, Edit2, Trash2, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import StatCard from '../../components/StatCard';

const defaultForm = {
  name: '', code: '', discount_type: 'percentage', value: '',
  applies_to_plan: 'all', applies_to_admission: false,
  program: '', valid_from: '', valid_until: '', max_uses: '', is_active: true,
};

function FormField({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <button type="button" onClick={() => onChange(!checked)}
      className={`relative w-10 h-5 rounded-full transition-all ${checked ? 'bg-primary-500' : 'bg-slate-200 dark:bg-white/10'}`}>
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

function DiscountModal({ discount, programs, onClose, onSaved }) {
  const editing = !!discount;
  const [form, setForm] = useState(editing ? { ...defaultForm, ...discount, program: discount.program || '' } : { ...defaultForm });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name.trim() || !form.value) { alert('Name and value are required'); return; }
    setSaving(true);
    const payload = {
      ...form,
      program: form.program || null,
      max_uses: form.max_uses || null,
      valid_from: form.valid_from || null,
      valid_until: form.valid_until || null,
    };
    try {
      if (editing) await discountsAPI.update(discount.id, payload);
      else         await discountsAPI.create(payload);
      onSaved();
      onClose();
    } catch (e) {
      alert(e.response?.data?.detail || JSON.stringify(e.response?.data) || 'Save failed');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0f1420] border border-gray-200 dark:border-white/10 shadow-2xl"
        onClick={e => e.stopPropagation()}>

        <div className="p-6 border-b border-slate-100 dark:border-white/8 flex items-center justify-between">
          <div className="text-xl font-bold text-slate-900 dark:text-white">
            {editing ? 'Edit Discount' : 'New Discount'}
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 dark:text-white/50 transition-colors">
            ✕
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Name *">
              <input value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="e.g. Early Bird" className="input-field" />
            </FormField>
            <FormField label="Code (auto-generated if blank)">
              <input value={form.code} onChange={e => set('code', e.target.value.toUpperCase())}
                placeholder="e.g. EARLY10" className="input-field font-mono" />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Discount Type">
              <select value={form.discount_type} onChange={e => set('discount_type', e.target.value)} className="input-field">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (Rs.)</option>
              </select>
            </FormField>
            <FormField label={form.discount_type === 'percentage' ? 'Value (%)' : 'Amount (Rs.)'}>
              <input type="number" value={form.value} onChange={e => set('value', e.target.value)}
                placeholder={form.discount_type === 'percentage' ? 'e.g. 10' : 'e.g. 500'} className="input-field" />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Applies to Plan">
              <select value={form.applies_to_plan} onChange={e => set('applies_to_plan', e.target.value)} className="input-field">
                <option value="all">All Plans</option>
                <option value="monthly">Monthly Only</option>
                <option value="quarterly">Quarterly Only</option>
                <option value="annual">Annual Only</option>
              </select>
            </FormField>
            <FormField label="Program (blank = all programs)">
              <select value={form.program} onChange={e => set('program', e.target.value)} className="input-field">
                <option value="">All Programs</option>
                {programs.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </FormField>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/3 border border-slate-100 dark:border-white/8">
            <span className="text-sm text-slate-700 dark:text-slate-300">Also applies to admission fee</span>
            <Toggle checked={form.applies_to_admission} onChange={v => set('applies_to_admission', v)} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Valid From">
              <input type="date" value={form.valid_from} onChange={e => set('valid_from', e.target.value)} className="input-field" />
            </FormField>
            <FormField label="Valid Until">
              <input type="date" value={form.valid_until} onChange={e => set('valid_until', e.target.value)} className="input-field" />
            </FormField>
          </div>

          <FormField label="Max Uses (blank = unlimited)">
            <input type="number" value={form.max_uses} onChange={e => set('max_uses', e.target.value)}
              placeholder="Unlimited" className="input-field" />
          </FormField>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/3 border border-slate-100 dark:border-white/8">
            <span className="text-sm text-slate-700 dark:text-slate-300">Active</span>
            <Toggle checked={form.is_active} onChange={v => set('is_active', v)} />
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button onClick={save} disabled={saving} className="btn-primary flex-1 justify-center">
              {saving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Discount'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DiscountManagement() {
  const [discounts, setDiscounts] = useState([]);
  const [programs,  setPrograms]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [modal,     setModal]     = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, pRes] = await Promise.all([discountsAPI.list(), programsAPI.list()]);
      setDiscounts(Array.isArray(dRes.data) ? dRes.data : dRes.data.results ?? []);
      setPrograms(Array.isArray(pRes.data) ? pRes.data : pRes.data.results ?? []);
    } catch { } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const del = async (id) => {
    if (!window.confirm('Delete this discount?')) return;
    try {
      await discountsAPI.delete(id);
      setDiscounts(prev => prev.filter(d => d.id !== id));
    } catch { alert('Delete failed'); }
  };

  const active   = discounts.filter(d => d.is_active && d.is_valid).length;
  const inactive = discounts.filter(d => !d.is_active || !d.is_valid).length;
  const total    = discounts.length;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Tag size={22} className="text-primary-500" />
            Discounts
          </h1>
          <p className="page-subtitle">Create and manage discount campaigns for enrollment fees</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn-ghost text-sm">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
          <button onClick={() => setModal('new')} className="btn-primary">
            <Plus size={14} />
            New Discount
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard icon={Tag}         label="Total Discounts" value={total}    color="blue" />
        <StatCard icon={CheckCircle} label="Active & Valid"  value={active}   color="green" />
        <StatCard icon={XCircle}     label="Inactive/Expired" value={inactive} color="red" />
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="glass-card p-5 h-36 animate-pulse" />)}
        </div>
      ) : discounts.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <Tag size={36} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-slate-500 font-medium">No discounts yet</p>
          <p className="text-slate-400 text-sm mt-1">Create discount campaigns for programs or plans</p>
          <button onClick={() => setModal('new')} className="btn-primary mt-5">
            <Plus size={14} />
            Create First Discount
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {discounts.map(d => (
            <div key={d.id} className="glass-card p-5 hover:shadow-glass-md transition-all duration-300 hover:-translate-y-0.5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{d.name}</div>
                  <div className="font-mono text-xs text-slate-400 mt-0.5">{d.code}</div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                    d.is_active && d.is_valid
                      ? 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/8'
                  }`}>
                    {d.is_active && d.is_valid ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/3 border border-slate-100 dark:border-white/8 mb-3">
                <div className="text-2xl font-black text-primary-600 dark:text-primary-400">
                  {d.discount_type === 'percentage' ? `${d.value}%` : `Rs. ${d.value}`}
                  <span className="text-sm font-normal text-slate-400 ml-2">off</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Applies to: <span className="font-medium capitalize">{d.applies_to_plan === 'all' ? 'All plans' : d.applies_to_plan}</span>
                  {d.applies_to_admission && ' · incl. admission fee'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mb-4">
                <div>Program: {d.program_title || 'All programs'}</div>
                <div>Used: {d.times_used}{d.max_uses ? `/${d.max_uses}` : ' (unlimited)'}</div>
                {d.valid_from  && <div>From: {new Date(d.valid_from).toLocaleDateString()}</div>}
                {d.valid_until && <div>Until: {new Date(d.valid_until).toLocaleDateString()}</div>}
              </div>

              <div className="flex gap-2 border-t border-slate-100 dark:border-white/8 pt-3">
                <button onClick={() => setModal(d)} className="btn-ghost text-xs flex-1 justify-center">
                  <Edit2 size={12} />
                  Edit
                </button>
                <button onClick={() => del(d.id)}
                  className="flex-1 py-1.5 rounded-xl text-xs font-semibold bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 border border-red-200 dark:border-red-500/20 transition-all flex items-center justify-center gap-1.5">
                  <Trash2 size={12} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <DiscountModal
          discount={modal === 'new' ? null : modal}
          programs={programs}
          onClose={() => setModal(null)}
          onSaved={load}
        />
      )}
    </div>
  );
}
