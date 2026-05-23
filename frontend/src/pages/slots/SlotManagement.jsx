import React, { useState, useEffect, useCallback } from 'react';
import { slotsAPI, coachesAPI, studentsAPI, programsAPI } from '../../services/api';
import Modal from '../../components/Modal';
import toast from 'react-hot-toast';
import { Plus, Clock, Users, UserCheck, Edit2, Trash2, UserPlus, LayoutGrid } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SLOT_INITIAL = { name: '', start_time: '', end_time: '', capacity: 20, days: [], is_active: true, description: '', program: '' };

function SlotCard({ slot, onAssignCoach, onAssignStudent, onEdit, onDelete }) {
  const days = Array.isArray(slot.days) ? slot.days.map(d => d.slice(0, 3)).join(', ') : (slot.days || '');
  const pct = slot.capacity > 0 ? Math.round((slot.enrolled_count / slot.capacity) * 100) : 0;
  const barColor = pct >= 90 ? '#ef4444' : pct >= 70 ? '#f59e0b' : '#10b981';

  return (
    <div className="glass-card overflow-hidden group hover:shadow-glass-md transition-all duration-300 hover:-translate-y-0.5">
      {/* Top accent */}
      <div className="h-1" style={{ background: `linear-gradient(90deg, ${barColor}, ${barColor}40)` }} />

      <div className="p-5">
        <div className="flex items-start justify-between mb-3 gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-slate-900 dark:text-white text-sm truncate">{slot.name}</h3>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
              <Clock size={11} />
              <span>{slot.start_time?.slice(0, 5)} – {slot.end_time?.slice(0, 5)}</span>
            </div>
            {days && <p className="text-[11px] text-slate-400 mt-0.5">{days}</p>}
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${slot.is_active ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-slate-500/10 text-slate-400 border border-slate-500/15'}`}>
              {slot.is_active ? 'Active' : 'Inactive'}
            </span>
            {slot.program_name && (
              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-violet-500/10 text-violet-400 border border-violet-500/15 truncate max-w-[120px]">
                {slot.program_name}
              </span>
            )}
          </div>
        </div>

        {/* Capacity bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Capacity</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">{slot.enrolled_count}/{slot.capacity}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/8 overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: barColor }} />
          </div>
        </div>

        {/* Coaches */}
        {slot.coaches?.length > 0 && (
          <div className="mb-4">
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Users size={9} /> Coaches
            </p>
            <div className="flex flex-wrap gap-1.5">
              {slot.coaches.map(c => (
                <span key={c.id} className="text-xs font-medium px-2 py-0.5 rounded-full"
                  style={{ background: 'rgba(99,102,241,0.08)', color: '#6366f1', border: '1px solid rgba(99,102,241,0.12)' }}>
                  {c.coach_name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-white/5">
          <div className="flex items-center gap-1">
            <button onClick={() => onAssignCoach(slot)}
              className="flex items-center gap-1 text-xs font-medium text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-500/10 px-2 py-1 rounded-lg transition-all">
              <UserPlus size={11} /> Coach
            </button>
            <button onClick={() => onAssignStudent(slot)}
              className="flex items-center gap-1 text-xs font-medium text-accent-600 dark:text-accent-400 hover:bg-accent-50 dark:hover:bg-accent-500/10 px-2 py-1 rounded-lg transition-all">
              <UserCheck size={11} /> Student
            </button>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => onEdit(slot)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/8 transition-all">
              <Edit2 size={13} />
            </button>
            <button onClick={() => onDelete(slot)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all">
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SlotManagement() {
  const [slots,    setSlots]    = useState([]);
  const [coaches,  setCoaches]  = useState([]);
  const [students, setStudents] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading,  setLoading]  = useState(true);

  const [programFilter, setProgramFilter] = useState('all');

  const [showSlotModal,    setShowSlotModal]    = useState(false);
  const [showCoachModal,   setShowCoachModal]   = useState(false);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [selectedSlot,     setSelectedSlot]     = useState(null);
  const [slotForm,         setSlotForm]         = useState(SLOT_INITIAL);
  const [selectedCoachId,  setSelectedCoachId]  = useState('');
  const [selectedStudentId,setSelectedStudentId] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchSlots = useCallback(() => {
    setLoading(true);
    const params = programFilter !== 'all' ? { program: programFilter } : {};
    slotsAPI.list(params)
      .then(res => setSlots(res.data.results || res.data))
      .catch(() => toast.error('Failed to load slots'))
      .finally(() => setLoading(false));
  }, [programFilter]);

  useEffect(() => { fetchSlots(); }, [fetchSlots]);

  useEffect(() => {
    coachesAPI.list({ status: 'available' }).then(res => setCoaches(res.data.results || res.data));
    studentsAPI.list({ status: 'active', page_size: 200 }).then(res => setStudents(res.data.results || res.data));
    programsAPI.list().then(res => setPrograms(Array.isArray(res.data) ? res.data : res.data.results ?? []));
  }, []);

  const toggleDay = (day) => setSlotForm(p => ({
    ...p,
    days: p.days.includes(day) ? p.days.filter(d => d !== day) : [...p.days, day],
  }));

  const handleSaveSlot = async () => {
    if (!slotForm.name || !slotForm.start_time || !slotForm.end_time) {
      toast.error('Name, start and end time are required'); return;
    }
    setSaving(true);
    const payload = { ...slotForm, program: slotForm.program || null };
    try {
      if (selectedSlot) {
        await slotsAPI.update(selectedSlot.id, payload);
        toast.success('Slot updated');
      } else {
        await slotsAPI.create(payload);
        toast.success('Slot created');
      }
      setShowSlotModal(false); setSelectedSlot(null); setSlotForm(SLOT_INITIAL); fetchSlots();
    } catch (err) {
      toast.error(err.response?.data?.error || JSON.stringify(err.response?.data) || 'Failed to save slot');
    } finally { setSaving(false); }
  };

  const handleAssignCoach = async () => {
    if (!selectedCoachId) { toast.error('Select a coach'); return; }
    try {
      await slotsAPI.assignCoach(selectedSlot.id, { coach_id: selectedCoachId });
      toast.success('Coach assigned'); setShowCoachModal(false); fetchSlots();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to assign coach'); }
  };

  const handleAssignStudent = async () => {
    if (!selectedStudentId) { toast.error('Select a student'); return; }
    try {
      await slotsAPI.assignStudent(selectedSlot.id, { student_id: selectedStudentId });
      toast.success('Student assigned'); setShowStudentModal(false); fetchSlots();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to assign student'); }
  };

  const handleDelete = async (slot) => {
    if (!window.confirm(`Delete slot "${slot.name}"?`)) return;
    try { await slotsAPI.delete(slot.id); toast.success('Slot deleted'); fetchSlots(); }
    catch { toast.error('Delete failed'); }
  };

  const openEdit = (slot) => {
    setSelectedSlot(slot);
    setSlotForm({
      name: slot.name, start_time: slot.start_time, end_time: slot.end_time,
      capacity: slot.capacity, days: slot.days || [], is_active: slot.is_active,
      description: slot.description || '', program: slot.program || '',
    });
    setShowSlotModal(true);
  };

  const openNew = () => {
    setSelectedSlot(null);
    setSlotForm({
      ...SLOT_INITIAL,
      program: programFilter !== 'all' ? programFilter : '',
    });
    setShowSlotModal(true);
  };

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Clock size={22} className="text-cyan-500" />
            Time Slots
          </h1>
          <p className="page-subtitle">Schedule management linked to academy programs</p>
        </div>
        <button onClick={openNew} className="btn-primary self-start sm:self-auto">
          <Plus size={15} /> New Slot
        </button>
      </div>

      {/* Program filter tabs */}
      <div className="glass-card p-1 flex flex-wrap gap-1">
        <button
          onClick={() => setProgramFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            programFilter === 'all'
              ? 'bg-primary-500 text-white shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
          }`}>
          <LayoutGrid size={11} className="inline mr-1.5" />
          All Programs
        </button>
        {programs.map(p => (
          <button key={p.id}
            onClick={() => setProgramFilter(String(p.id))}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all truncate max-w-[180px] ${
              programFilter === String(p.id)
                ? 'bg-primary-500 text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
            }`}>
            {p.title}
          </button>
        ))}
        <button
          onClick={() => setProgramFilter('unlinked')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            programFilter === 'unlinked'
              ? 'bg-slate-600 text-white shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
          }`}>
          Unlinked
        </button>
      </div>

      {/* Slot grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="glass-card p-5 h-48 animate-pulse" />
          ))}
        </div>
      ) : slots.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <Clock size={36} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-slate-500 font-medium">No time slots found</p>
          <p className="text-slate-400 text-sm mt-1">
            {programFilter !== 'all' ? 'No slots linked to this program yet.' : 'Create your first slot to get started.'}
          </p>
          <button onClick={openNew} className="btn-primary mt-5">
            <Plus size={14} /> New Slot
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {slots.map(slot => (
            <SlotCard key={slot.id} slot={slot}
              onAssignCoach={s => { setSelectedSlot(s); setShowCoachModal(true); }}
              onAssignStudent={s => { setSelectedSlot(s); setShowStudentModal(true); }}
              onEdit={openEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Slot Form Modal */}
      <Modal isOpen={showSlotModal} onClose={() => setShowSlotModal(false)}
        title={selectedSlot ? 'Edit Time Slot' : 'New Time Slot'}>
        <div className="space-y-4">

          {/* Program link */}
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 block">
              Linked Program
            </label>
            <select className="input-field"
              value={slotForm.program}
              onChange={e => setSlotForm(p => ({ ...p, program: e.target.value }))}>
              <option value="">— No program (standalone) —</option>
              {programs.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 block">Slot Name *</label>
            <input className="input-field" placeholder="e.g. Morning Batch"
              value={slotForm.name} onChange={e => setSlotForm(p => ({ ...p, name: e.target.value }))} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 block">Start Time *</label>
              <input type="time" className="input-field"
                value={slotForm.start_time} onChange={e => setSlotForm(p => ({ ...p, start_time: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 block">End Time *</label>
              <input type="time" className="input-field"
                value={slotForm.end_time} onChange={e => setSlotForm(p => ({ ...p, end_time: e.target.value }))} />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 block">Capacity</label>
            <input type="number" className="input-field" min="1"
              value={slotForm.capacity} onChange={e => setSlotForm(p => ({ ...p, capacity: e.target.value }))} />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 block">Training Days</label>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map(day => (
                <button key={day} type="button" onClick={() => toggleDay(day)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    slotForm.days.includes(day)
                      ? 'text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10'
                  }`}
                  style={slotForm.days.includes(day) ? { background: 'linear-gradient(135deg, #6366f1, #4f46e5)', boxShadow: '0 2px 8px rgba(99,102,241,0.3)' } : {}}>
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer">
            <div className={`relative w-10 h-5 rounded-full transition-all duration-200 ${slotForm.is_active ? 'bg-primary-500' : 'bg-slate-300 dark:bg-white/10'}`}
              onClick={() => setSlotForm(p => ({ ...p, is_active: !p.is_active }))}>
              <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-all duration-200 ${slotForm.is_active ? 'translate-x-5' : ''}`} />
            </div>
            <span className="text-sm text-slate-700 dark:text-slate-300 font-medium">Active slot</span>
          </label>

          <div className="flex gap-3 pt-1">
            <button onClick={handleSaveSlot} disabled={saving} className="btn-primary flex-1">
              {saving
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</>
                : selectedSlot ? 'Update Slot' : 'Create Slot'}
            </button>
            <button onClick={() => setShowSlotModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>

      {/* Assign Coach Modal */}
      <Modal isOpen={showCoachModal} onClose={() => setShowCoachModal(false)}
        title="Assign Coach" subtitle={selectedSlot?.name}>
        <div className="space-y-4">
          <select className="input-field" value={selectedCoachId} onChange={e => setSelectedCoachId(e.target.value)}>
            <option value="">Select a coach...</option>
            {coaches.map(c => <option key={c.id} value={c.id}>{c.full_name} — {c.specialisation?.replace('_', ' ')}</option>)}
          </select>
          <div className="flex gap-3">
            <button onClick={handleAssignCoach} className="btn-primary flex-1">Assign Coach</button>
            <button onClick={() => setShowCoachModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>

      {/* Assign Student Modal */}
      <Modal isOpen={showStudentModal} onClose={() => setShowStudentModal(false)}
        title="Assign Student" subtitle={selectedSlot?.name}>
        <div className="space-y-4">
          {selectedSlot?.available_spots === 0 && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400 font-medium">
              ⚠️ This slot is at full capacity
            </div>
          )}
          <select className="input-field" value={selectedStudentId} onChange={e => setSelectedStudentId(e.target.value)}>
            <option value="">Select a student...</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.full_name} ({s.student_id})</option>)}
          </select>
          <div className="flex gap-3">
            <button onClick={handleAssignStudent} disabled={selectedSlot?.available_spots === 0} className="btn-primary flex-1">
              Assign Student
            </button>
            <button onClick={() => setShowStudentModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
