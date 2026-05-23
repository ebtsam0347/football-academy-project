import { useState, useEffect, useCallback } from 'react';
import { programsAPI, coachesAPI, slotsAPI, mediaUrl } from '../../services/api';
import toast from 'react-hot-toast';
import { Plus, Eye, EyeOff, CheckCircle, PauseCircle, Edit2, Trash2, DollarSign, Users, Clock, X, ChevronDown, ChevronUp } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const defaultProgramForm = {
  title: '', description: '', age_group: '',
  monthly_fee: '', total_seats: 30, available_seats: 30,
  admission_fee_enabled: false, admission_fee_amount: '', admission_fee_waiver_months: '',
  billing_cycle: 'calendar',
  is_visible: true, is_active: true,
  registration_deadline: '', badge: '', order: 0,
  coaches: [], training_days: [], image: null,
};

const defaultSlotForm = {
  name: '', start_time: '', end_time: '', capacity: 20, days: [], coach: '', description: '',
};

function FieldLabel({ children }) {
  return (
    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
      {children}
    </label>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <button type="button" onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-all ${checked ? 'bg-primary-500' : 'bg-slate-200 dark:bg-white/10'}`}>
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
      {label && <span className="text-sm text-slate-600 dark:text-slate-400">{label}</span>}
    </label>
  );
}

function SectionHeader({ children }) {
  return (
    <div className="pt-4 border-t border-slate-100 dark:border-white/8">
      <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">{children}</p>
    </div>
  );
}

function SlotForm({ slot, coaches, programId, onSaved, onCancel }) {
  const editing = !!slot?.id;
  const [form, setForm] = useState(
    editing
      ? { name: slot.name, start_time: slot.start_time, end_time: slot.end_time, capacity: slot.capacity, days: slot.days || [], coach: slot.coach || '', description: slot.description || '' }
      : { ...defaultSlotForm }
  );
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleDay = d => set('days', form.days.includes(d) ? form.days.filter(x => x !== d) : [...form.days, d]);

  const save = async () => {
    if (!form.name.trim()) { toast.error('Slot name is required'); return; }
    setSaving(true);
    const payload = { ...form, program: programId, coach: form.coach || null };
    try {
      if (editing) await slotsAPI.update(slot.id, payload);
      else         await slotsAPI.create(payload);
      onSaved();
    } catch (e) {
      toast.error(JSON.stringify(e.response?.data) || 'Save failed');
    } finally { setSaving(false); }
  };

  return (
    <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/3 border border-slate-200 dark:border-white/10 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <FieldLabel>Slot Name *</FieldLabel>
          <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Morning Batch" className="input-field" />
        </div>
        <div>
          <FieldLabel>Capacity</FieldLabel>
          <input type="number" value={form.capacity} onChange={e => set('capacity', +e.target.value)} className="input-field" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <FieldLabel>Start Time</FieldLabel>
          <input type="time" value={form.start_time} onChange={e => set('start_time', e.target.value)} className="input-field" />
        </div>
        <div>
          <FieldLabel>End Time</FieldLabel>
          <input type="time" value={form.end_time} onChange={e => set('end_time', e.target.value)} className="input-field" />
        </div>
      </div>
      <div>
        <FieldLabel>Days</FieldLabel>
        <div className="flex flex-wrap gap-1.5">
          {DAYS.map(d => (
            <button key={d} type="button" onClick={() => toggleDay(d)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                form.days.includes(d) ? 'text-white bg-emerald-500' : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400'
              }`}>
              {d.slice(0, 3)}
            </button>
          ))}
        </div>
      </div>
      <div>
        <FieldLabel>Assigned Coach</FieldLabel>
        <select value={form.coach} onChange={e => set('coach', e.target.value ? +e.target.value : '')} className="input-field">
          <option value="">— No coach —</option>
          {coaches.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
        </select>
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={onCancel} className="btn-secondary flex-1 justify-center text-xs py-1.5">Cancel</button>
        <button onClick={save} disabled={saving} className="btn-primary flex-1 justify-center text-xs py-1.5">
          {saving ? 'Saving...' : editing ? 'Update Slot' : 'Add Slot'}
        </button>
      </div>
    </div>
  );
}

function ProgramModal({ program, coaches, onClose, onSaved }) {
  const editing = !!program;
  const [form, setForm] = useState(
    editing
      ? { ...defaultProgramForm, ...program, coaches: program.coaches_detail?.map(c => c.id) || [], image: null }
      : { ...defaultProgramForm }
  );
  const [preview, setPreview] = useState(editing && program.image ? mediaUrl(program.image) : null);
  const [saving, setSaving] = useState(false);

  // Slot management (only for existing programs)
  const [slots, setSlots] = useState(editing ? (program.slots || []) : []);
  const [showSlots, setShowSlots] = useState(false);
  const [slotEditTarget, setSlotEditTarget] = useState(null); // null=none, 'new'=new form, slot obj=edit

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleCoach = id => set('coaches', form.coaches.includes(id) ? form.coaches.filter(x => x !== id) : [...form.coaches, id]);

  const refreshSlots = async () => {
    if (!program?.id) return;
    try {
      const r = await slotsAPI.list({ program: program.id });
      setSlots(Array.isArray(r.data) ? r.data : r.data.results ?? []);
    } catch {}
  };

  const deleteSlot = async (slotId) => {
    if (!window.confirm('Delete this slot?')) return;
    try {
      await slotsAPI.delete(slotId);
      setSlots(prev => prev.filter(s => s.id !== slotId));
      toast.success('Slot deleted');
    } catch { toast.error('Delete failed'); }
  };

  const save = async () => {
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    setSaving(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (k === 'image' && v)         { fd.append('image', v); return; }
      if (k === 'image')                return;
      if (k === 'coaches')              { form.coaches.forEach(id => fd.append('coaches', id)); return; }
      if (Array.isArray(v))             { fd.append(k, JSON.stringify(v)); return; }
      if (v !== null && v !== undefined) fd.append(k, v);
    });
    try {
      if (editing) await programsAPI.update(program.id, fd);
      else         await programsAPI.create(fd);
      toast.success(editing ? 'Program updated' : 'Program created');
      onSaved();
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.detail || JSON.stringify(e.response?.data) || 'Save failed');
    } finally { setSaving(false); }
  };

  const fmtTime = t => {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hr = +h; const ampm = hr >= 12 ? 'PM' : 'AM';
    return `${hr % 12 || 12}:${m} ${ampm}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0f1420] border border-gray-200 dark:border-white/10 shadow-2xl"
        onClick={e => e.stopPropagation()}>

        <div className="p-6 border-b border-slate-100 dark:border-white/8 flex items-center justify-between sticky top-0 bg-white dark:bg-[#0f1420] z-10">
          <div className="text-xl font-black text-slate-900 dark:text-white">{editing ? 'Edit Program' : 'New Program'}</div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 dark:text-white/50 transition-colors">
            <X size={14} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Banner */}
          <div>
            <FieldLabel>Program Banner</FieldLabel>
            <label className="flex items-center gap-4 cursor-pointer group">
              {preview
                ? <img src={preview} alt="preview" className="w-28 h-16 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-white/10" />
                : <div className="w-28 h-16 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-2xl">🖼</div>
              }
              <div>
                <div className="text-sm text-slate-700 dark:text-slate-300 font-medium">Upload Image</div>
                <div className="text-xs text-slate-400">JPG, PNG — 800×400 recommended</div>
              </div>
              <input type="file" accept="image/*" onChange={e => {
                const f = e.target.files[0];
                if (f) { set('image', f); setPreview(URL.createObjectURL(f)); }
              }} className="hidden" />
            </label>
          </div>

          <div>
            <FieldLabel>Program Title *</FieldLabel>
            <input value={form.title} onChange={e => set('title', e.target.value)}
              placeholder="e.g. Junior Academy" className="input-field" />
          </div>

          <div>
            <FieldLabel>Description</FieldLabel>
            <textarea rows={3} value={form.description} onChange={e => set('description', e.target.value)}
              placeholder="Describe the program..." className="input-field resize-none" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel>Age Group</FieldLabel>
              <input value={form.age_group} onChange={e => set('age_group', e.target.value)}
                placeholder="e.g. 6–10 years" className="input-field" />
            </div>
            <div>
              <FieldLabel>Monthly Fee (Rs.) *</FieldLabel>
              <input type="number" value={form.monthly_fee} onChange={e => set('monthly_fee', e.target.value)} className="input-field" />
            </div>
          </div>

          {/* Admission fee */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/3 border border-slate-100 dark:border-white/8 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Admission Fee</span>
              <Toggle checked={form.admission_fee_enabled} onChange={v => set('admission_fee_enabled', v)} />
            </div>
            {form.admission_fee_enabled && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel>Admission Fee Amount (Rs.)</FieldLabel>
                  <input type="number" value={form.admission_fee_amount}
                    onChange={e => set('admission_fee_amount', e.target.value)} className="input-field" />
                </div>
                <div>
                  <FieldLabel>Waiver Duration (months)</FieldLabel>
                  <input type="number" value={form.admission_fee_waiver_months}
                    onChange={e => set('admission_fee_waiver_months', e.target.value)}
                    placeholder="0 = no waiver" className="input-field" />
                  <p className="text-xs text-slate-400 mt-1">New students within this period pay Rs. 0 admission</p>
                </div>
              </div>
            )}
          </div>

          {/* Billing cycle */}
          <div>
            <FieldLabel>Billing Cycle</FieldLabel>
            <select value={form.billing_cycle} onChange={e => set('billing_cycle', e.target.value)} className="input-field">
              <option value="calendar">Calendar Month (1st of next month)</option>
              <option value="exact">Exact Date (same day each month)</option>
            </select>
          </div>

          <SectionHeader>Capacity & Settings</SectionHeader>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel>Total Seats</FieldLabel>
              <input type="number" value={form.total_seats} onChange={e => set('total_seats', +e.target.value)} className="input-field" />
            </div>
            <div>
              <FieldLabel>Available Seats</FieldLabel>
              <input type="number" value={form.available_seats} onChange={e => set('available_seats', +e.target.value)} className="input-field" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel>Registration Deadline</FieldLabel>
              <input type="date" value={form.registration_deadline}
                onChange={e => set('registration_deadline', e.target.value)} className="input-field" />
            </div>
            <div>
              <FieldLabel>Badge</FieldLabel>
              <select value={form.badge} onChange={e => set('badge', e.target.value)} className="input-field">
                <option value="">None</option>
                <option value="popular">Popular</option>
                <option value="new">New</option>
                <option value="limited">Limited Seats</option>
                <option value="free">Free Trial</option>
              </select>
            </div>
          </div>

          {coaches.length > 0 && (
            <div>
              <FieldLabel>Assign Coaches (Program Level)</FieldLabel>
              <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto p-1">
                {coaches.map(c => (
                  <button key={c.id} type="button" onClick={() => toggleCoach(c.id)}
                    className={`flex items-center gap-2 p-2 rounded-xl text-xs transition-all text-left ${
                      form.coaches.includes(c.id)
                        ? 'bg-primary-50 dark:bg-primary-600/20 border border-primary-200 dark:border-primary-500/30 text-primary-700 dark:text-primary-300'
                        : 'bg-slate-50 dark:bg-white/3 border border-slate-100 dark:border-white/8 text-slate-600 dark:text-slate-400'
                    }`}>
                    <span className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center font-bold text-primary-600 dark:text-primary-400 flex-shrink-0">
                      {c.full_name.charAt(0)}
                    </span>
                    <span className="truncate">{c.full_name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-5 pt-2">
            <Toggle checked={form.is_visible} onChange={v => set('is_visible', v)} label="Visible on Website" />
            <Toggle checked={form.is_active}  onChange={v => set('is_active', v)}  label="Accepting Enrollments" />
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button onClick={save} disabled={saving} className="btn-primary flex-1 justify-center">
              {saving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Program'}
            </button>
          </div>

          {/* ── Time Slots (edit mode only) ── */}
          {editing && (
            <div className="border-t border-slate-100 dark:border-white/8 pt-4">
              <button type="button" onClick={() => { setShowSlots(v => !v); if (!showSlots) refreshSlots(); }}
                className="w-full flex items-center justify-between text-sm font-bold text-slate-700 dark:text-slate-200 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                <div className="flex items-center gap-2">
                  <Clock size={15} />
                  Time Slots ({slots.length})
                </div>
                {showSlots ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>

              {showSlots && (
                <div className="mt-3 space-y-2">
                  {slots.map(s => (
                    slotEditTarget?.id === s.id
                      ? <SlotForm key={s.id} slot={s} coaches={coaches} programId={program.id}
                          onSaved={() => { refreshSlots(); setSlotEditTarget(null); }}
                          onCancel={() => setSlotEditTarget(null)} />
                      : (
                        <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/3 border border-slate-100 dark:border-white/8">
                          <div>
                            <div className="text-sm font-semibold text-slate-800 dark:text-white">{s.name}</div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              {fmtTime(s.start_time)} – {fmtTime(s.end_time)}
                              {s.days?.length > 0 && <> · {s.days.map(d => d.slice(0, 3)).join(', ')}</>}
                              {s.coach_name && <> · {s.coach_name}</>}
                              {' · '}{s.capacity} seats
                            </div>
                          </div>
                          <div className="flex gap-1 ml-2">
                            <button onClick={() => setSlotEditTarget(s)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition-all">
                              <Edit2 size={12} />
                            </button>
                            <button onClick={() => deleteSlot(s.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all">
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      )
                  ))}

                  {slotEditTarget === 'new' ? (
                    <SlotForm coaches={coaches} programId={program.id}
                      onSaved={() => { refreshSlots(); setSlotEditTarget(null); }}
                      onCancel={() => setSlotEditTarget(null)} />
                  ) : (
                    <button type="button" onClick={() => setSlotEditTarget('new')}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400 hover:border-primary-300 dark:hover:border-primary-500/30 hover:text-primary-600 dark:hover:text-primary-400 transition-all">
                      <Plus size={13} /> Add Slot
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProgramsAdmin() {
  const [programs, setPrograms] = useState([]);
  const [coaches,  setCoaches]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([programsAPI.list(), coachesAPI.list()]);
      setPrograms(Array.isArray(pRes.data) ? pRes.data : pRes.data.results ?? []);
      setCoaches(Array.isArray(cRes.data)  ? cRes.data  : cRes.data.results  ?? []);
    } catch { } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggle = async (id, field) => {
    try {
      const { data } = await programsAPI.toggle(id, field);
      setPrograms(prev => prev.map(p => p.id === id ? data : p));
    } catch { toast.error('Toggle failed'); }
  };

  const del = async (id) => {
    if (!window.confirm('Delete this program? This cannot be undone.')) return;
    try {
      await programsAPI.delete(id);
      setPrograms(prev => prev.filter(p => p.id !== id));
      toast.success('Program deleted');
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Academy Programs</h1>
          <p className="page-subtitle">Programs shown on the public website and enrollment form</p>
        </div>
        <button onClick={() => setModal('new')} className="btn-success">
          <Plus size={14} />
          New Program
        </button>
      </div>

      <div className="alert-info">
        <div className="w-8 h-8 rounded-xl bg-primary-100 dark:bg-primary-500/15 flex items-center justify-center flex-shrink-0">
          <DollarSign size={14} className="text-primary-500" />
        </div>
        <p className="text-sm text-primary-700 dark:text-primary-300">
          Programs must be <strong>Active</strong> and <strong>Visible</strong> to appear publicly. Open a program to manage its <strong>Time Slots</strong>.
        </p>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="glass-card h-56 animate-pulse" />)}
        </div>
      ) : programs.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <div className="text-5xl mb-4">⚽</div>
          <div className="text-lg font-semibold text-slate-900 dark:text-white mb-2">No academy programs yet</div>
          <div className="text-sm text-slate-400 max-w-sm mx-auto">
            Create programs to display them on the public website and let students enroll.
          </div>
          <button onClick={() => setModal('new')} className="btn-primary mt-6">
            <Plus size={14} />
            Create First Program
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {programs.map(p => (
            <div key={p.id}
              className={`glass-card overflow-hidden transition-all duration-300 ${!p.is_visible || !p.is_active ? 'opacity-60' : 'hover:shadow-glass-md hover:-translate-y-0.5'}`}>
              {p.image ? (
                <img src={mediaUrl(p.image)} alt={p.title} className="w-full h-32 object-cover" />
              ) : (
                <div className="w-full h-32 flex items-center justify-center text-4xl"
                  style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, rgba(139,92,246,0.1) 100%)' }}>
                  ⚽
                </div>
              )}

              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="font-bold text-slate-900 dark:text-white leading-tight">{p.title}</div>
                  {p.badge && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-yellow-100 dark:bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-500/20 flex-shrink-0 ml-2">
                      {p.badge}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400 mb-3 line-clamp-2">{p.description}</p>

                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mb-3">
                  <div className="flex items-center gap-1"><Users size={10} /> {p.age_group}</div>
                  <div className="flex items-center gap-1"><DollarSign size={10} /> Rs. {p.monthly_fee}/mo</div>
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-white/20 inline-block" />
                    {p.available_seats}/{p.total_seats} seats
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock size={10} /> {p.slots?.length || 0} slot{p.slots?.length !== 1 ? 's' : ''}
                  </div>
                </div>

                {p.admission_fee_enabled && (
                  <div className="flex items-center gap-1 mb-3">
                    <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${
                      p.admission_fee_waived
                        ? 'bg-green-100 dark:bg-green-500/15 text-green-700 dark:text-green-400'
                        : 'bg-orange-100 dark:bg-orange-500/15 text-orange-700 dark:text-orange-400'
                    }`}>
                      {p.admission_fee_waived ? 'Admission Waived' : `+Rs. ${p.admission_fee_amount} admission`}
                    </span>
                  </div>
                )}

                {p.coaches_detail?.length > 0 && (
                  <div className="flex items-center gap-1 mb-3">
                    {p.coaches_detail.slice(0, 3).map(c => (
                      <div key={c.id}
                        className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center text-xs font-bold text-primary-600 dark:text-primary-400"
                        title={c.full_name}>
                        {c.full_name.charAt(0)}
                      </div>
                    ))}
                    {p.coaches_detail.length > 3 && <span className="text-xs text-slate-400">+{p.coaches_detail.length - 3}</span>}
                  </div>
                )}

                <div className="flex items-center gap-1.5 pt-3 border-t border-slate-100 dark:border-white/8">
                  <button onClick={() => toggle(p.id, 'is_visible')} title={p.is_visible ? 'Hide' : 'Show'}
                    className={`p-1.5 rounded-lg transition-all ${p.is_visible ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10' : 'text-slate-400 bg-slate-50 dark:bg-white/5'}`}>
                    {p.is_visible ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                  <button onClick={() => toggle(p.id, 'is_active')} title={p.is_active ? 'Deactivate' : 'Activate'}
                    className={`p-1.5 rounded-lg transition-all ${p.is_active ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10' : 'text-slate-400 bg-slate-50 dark:bg-white/5'}`}>
                    {p.is_active ? <CheckCircle size={13} /> : <PauseCircle size={13} />}
                  </button>
                  <div className="flex-1" />
                  <button onClick={() => setModal(p)} className="btn-ghost text-xs py-1 px-2.5">
                    <Edit2 size={11} />
                    Edit
                  </button>
                  <button onClick={() => del(p.id)}
                    className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <ProgramModal
          program={modal === 'new' ? null : modal}
          coaches={coaches}
          onClose={() => setModal(null)}
          onSaved={load}
        />
      )}
    </div>
  );
}
