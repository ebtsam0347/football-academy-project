import { useState, useEffect, useCallback } from 'react';
import { enrollmentAPI, coachesAPI, slotsAPI } from '../services/api';
import { UserCheck, Users, Calendar, FileText, CheckCircle } from 'lucide-react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function AssignModal({ enrollment, coaches, slots, onClose, onDone }) {
  const [coachId,   setCoachId]   = useState('');
  const [slotId,    setSlotId]    = useState('');
  const [days,      setDays]      = useState([]);
  const [startDate, setStartDate] = useState('');
  const [notes,     setNotes]     = useState('');
  const [saving,    setSaving]    = useState(false);

  const toggleDay = d => setDays(prev =>
    prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]
  );

  const save = async () => {
    if (!coachId) { alert('Please select a coach'); return; }
    setSaving(true);
    try {
      await enrollmentAPI.assignCoach({
        enrollment_id: enrollment.id,
        coach_id:      coachId,
        slot_id:       slotId || null,
        training_days: days,
        start_date:    startDate || null,
        notes,
      });
      onDone();
      onClose();
    } catch (e) {
      alert(e.response?.data?.error || 'Assignment failed');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#0f1420] border border-gray-200 dark:border-white/10 shadow-2xl"
        onClick={e => e.stopPropagation()}>

        <div className="p-6 border-b border-slate-100 dark:border-white/8 flex items-center justify-between">
          <div>
            <div className="font-mono text-xs text-slate-400 dark:text-white/40">{enrollment.application_number}</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white">{enrollment.full_name}</div>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 dark:text-white/50 transition-colors">
            ✕
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
              <Users size={11} />
              Assign Coach *
            </label>
            <select value={coachId} onChange={e => setCoachId(e.target.value)} className="input-field">
              <option value="">Select a coach</option>
              {coaches.map(c => (
                <option key={c.id} value={c.id}>
                  {c.full_name}{c.specialisation ? ` — ${c.specialisation}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
              <Calendar size={11} />
              Time Slot
            </label>
            <select value={slotId} onChange={e => setSlotId(e.target.value)} className="input-field">
              <option value="">No specific slot</option>
              {slots.map(s => <option key={s.id} value={s.id}>{s.name} ({s.start_time} – {s.end_time})</option>)}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
              <Calendar size={11} />
              Training Days
            </label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map(d => (
                <button key={d} type="button" onClick={() => toggleDay(d)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    days.includes(d)
                      ? 'text-white'
                      : 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/8'
                  }`}
                  style={days.includes(d) ? {
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    boxShadow: '0 2px 8px rgba(16,185,129,0.3)',
                  } : {}}>
                  {d.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
              <Calendar size={11} />
              Start Date
            </label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="input-field" />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
              <FileText size={11} />
              Notes
            </label>
            <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)}
              placeholder="Optional assignment notes..." className="input-field resize-none" />
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button onClick={save} disabled={saving} className="btn-success flex-1 justify-center">
              {saving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              {saving ? 'Assigning...' : 'Assign Coach'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CoachAssignment() {
  const [pending, setPending] = useState([]);
  const [coaches, setCoaches] = useState([]);
  const [slots,   setSlots]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pendingRes, coachRes, slotRes] = await Promise.all([
        enrollmentAPI.pendingAssignments(),
        coachesAPI.list(),
        slotsAPI.list(),
      ]);
      const rawP = pendingRes.data;
      setPending(Array.isArray(rawP) ? rawP : rawP.results ?? []);
      const rawC = coachRes.data;
      setCoaches(Array.isArray(rawC) ? rawC : rawC.results ?? []);
      const rawS = slotRes.data;
      setSlots(Array.isArray(rawS) ? rawS : rawS.results ?? []);
    } catch { } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="page-title flex items-center gap-2">
          <UserCheck size={22} className="text-accent-500" />
          Coach Assignment
        </h1>
        <p className="page-subtitle">Assign coaches and slots to students who have paid</p>
      </div>

      <div className="alert-info">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(6,182,212,0.1)' }}>
          <Users size={14} className="text-cyan-500" />
        </div>
        <div>
          <p className="font-semibold text-cyan-700 dark:text-cyan-400 text-sm">
            {pending.length} active student{pending.length !== 1 ? 's' : ''} without a coach
          </p>
          <p className="text-xs text-cyan-600 dark:text-cyan-500 mt-0.5">
            These students are enrolled and active — assign them a coach and schedule
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass-card p-5 h-36 animate-pulse" />
          ))}
        </div>
      ) : pending.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <CheckCircle size={36} className="mx-auto text-emerald-400 mb-3" />
          <p className="text-slate-700 dark:text-slate-300 font-semibold">All students have been assigned coaches</p>
          <p className="text-slate-400 text-sm mt-1">Nothing to action here right now</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {pending.map(e => (
            <div key={e.id} className="glass-card p-5 hover:shadow-glass-md transition-all duration-300 hover:-translate-y-0.5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-mono text-xs text-slate-400 dark:text-slate-500">{e.application_number}</div>
                  <div className="font-bold text-slate-900 dark:text-white">{e.full_name}</div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-100 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-500/20">
                  Pending
                </span>
              </div>
              <div className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                {e.gender === 'M' ? 'Male' : 'Female'}
                {e.age > 0 ? ` · Age ${e.age}` : e.date_of_birth ? ` · DOB: ${new Date(e.date_of_birth).toLocaleDateString('en-PK', { day:'numeric', month:'short', year:'numeric' })}` : ''}
                {e.city ? ` · ${e.city}` : ''}
              </div>
              <button onClick={() => setModal(e)} className="btn-success w-full justify-center text-sm">
                <UserCheck size={14} />
                Assign Coach
              </button>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <AssignModal
          enrollment={modal}
          coaches={coaches}
          slots={slots}
          onClose={() => setModal(null)}
          onDone={load}
        />
      )}
    </div>
  );
}
