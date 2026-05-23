import React, { useState, useEffect, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import { attendanceAPI, studentsAPI, coachesAPI } from '../../services/api';
import Table from '../../components/Table';
import Modal from '../../components/Modal';
import StatCard from '../../components/StatCard';
import toast from 'react-hot-toast';
import {
  CheckSquare, Camera, ClipboardList, Scan, Hand, RefreshCw,
  UserCheck, UserX, Clock, Users, Play, Square, ShieldOff, ShieldCheck, X
} from 'lucide-react';

const TABS = [
  { id: 'scan',    icon: Scan,          label: 'Face Scan' },
  { id: 'manual',  icon: Hand,          label: 'Manual'    },
  { id: 'records', icon: ClipboardList, label: 'Records'   },
];

function FeeBadge({ feePaid }) {
  if (feePaid === true)
    return (
      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
        <ShieldCheck size={9} /> Fee
      </span>
    );
  if (feePaid === false)
    return (
      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-red-500/10 border border-red-500/20 text-red-400">
        <ShieldOff size={9} /> Unpaid
      </span>
    );
  return null;
}

export default function Attendance() {
  const [tab, setTab]               = useState('scan');
  const [todayData, setTodayData]   = useState(null);
  const [scanning, setScanning]     = useState(false);
  const [cameraOn, setCameraOn]     = useState(false);
  const [lastMatch, setLastMatch]   = useState(null);
  const [manualForm, setManualForm] = useState({
    person_type: 'student', person_id: '', date: new Date().toISOString().slice(0, 10), status: 'present', notes: ''
  });
  const [students, setStudents]         = useState([]);
  const [coaches, setCoaches]           = useState([]);
  const [loading, setLoading]           = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [registerForm, setRegisterForm] = useState({ type: 'student', id: '' });
  const [markingFees, setMarkingFees]   = useState(false);
  const [feeResult, setFeeResult]       = useState(null);
  const webcamRef = useRef(null);

  const fetchToday = useCallback(() => {
    setLoading(true);
    attendanceAPI.studentsToday()
      .then(res => setTodayData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchToday(); }, [fetchToday]);
  useEffect(() => {
    studentsAPI.list({ status: 'active', page_size: 200 }).then(res => setStudents(res.data.results || res.data));
    coachesAPI.list({}).then(res => setCoaches(res.data.results || res.data));
  }, []);

  // Fee status for the currently selected manual student
  const manualStudentFee = (() => {
    if (manualForm.person_type !== 'student' || !manualForm.person_id || !todayData) return null;
    const sid = Number(manualForm.person_id);
    const marked = todayData.marked?.find(r => r.student === sid);
    if (marked) return marked.fee_paid;
    const unmarked = todayData.unmarked?.find(r => r.id === sid);
    if (unmarked) return unmarked.fee_paid;
    return null;
  })();

  const handleFaceScan = async () => {
    if (!webcamRef.current) return;
    const imgSrc = webcamRef.current.getScreenshot();
    if (!imgSrc) { toast.error('Failed to capture image'); return; }
    setScanning(true); setLastMatch(null);
    try {
      const blob = await fetch(imgSrc).then(r => r.blob());
      const fd = new FormData();
      fd.append('image', blob, 'scan.jpg');
      const res = await attendanceAPI.faceScan(fd);
      setLastMatch(res.data);
      if (res.data.fee_enforced)
        toast(`Fee absent: ${res.data.name} — fee not paid`, { icon: '🚫' });
      else if (res.data.already_marked)
        toast(`Already marked: ${res.data.name}`, { icon: 'ℹ️' });
      else
        toast.success(`Marked present: ${res.data.name}`);
      fetchToday();
    } catch (err) {
      const msg = err.response?.data?.error || 'Face not recognized';
      toast.error(msg); setLastMatch({ error: msg });
    } finally { setScanning(false); }
  };

  const handleManual = async () => {
    if (!manualForm.person_id) { toast.error('Select a person'); return; }
    try {
      const res = await attendanceAPI.manual(manualForm);
      if (res.data.fee_warning)
        toast(`Marked present — note: fee is unpaid for ${res.data.student_name || 'this student'}`, { icon: '⚠️', duration: 4000 });
      else
        toast.success('Attendance marked');
      fetchToday();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to mark attendance'); }
  };

  const handleMarkFeeAbsents = async () => {
    setMarkingFees(true);
    try {
      const res = await attendanceAPI.markFeeAbsents();
      setFeeResult(res.data);
      toast.success(`Marked ${res.data.marked_absent} students absent (fee unpaid)`);
      fetchToday();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to mark fee absents');
    } finally { setMarkingFees(false); }
  };

  const handleRegisterFace = async () => {
    if (!webcamRef.current || !registerForm.id) { toast.error('Select person and ensure camera is on'); return; }
    const imgSrc = webcamRef.current.getScreenshot();
    if (!imgSrc) { toast.error('Capture failed'); return; }
    try {
      const blob = await fetch(imgSrc).then(r => r.blob());
      const fd = new FormData(); fd.append('image', blob, 'face.jpg'); fd.append('type', registerForm.type); fd.append('id', registerForm.id);
      await attendanceAPI.registerFace(fd);
      toast.success('Face registered successfully'); setShowRegisterModal(false);
    } catch (err) { toast.error(err.response?.data?.error || 'Face registration failed'); }
  };

  const markedColumns = [
    {
      key: 'photo', label: '',
      render: r => r.student_photo
        ? <img src={r.student_photo} alt="" className="w-8 h-8 rounded-xl object-cover" />
        : <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
            {r.student_name?.[0]}
          </div>
    },
    { key: 'student_id', label: 'ID', render: r => <span className="font-mono text-xs text-slate-500">{r.student_id}</span> },
    {
      key: 'student_name', label: 'Name',
      render: r => (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-slate-800 dark:text-slate-200">{r.student_name}</span>
          <FeeBadge feePaid={r.fee_paid} />
        </div>
      )
    },
    {
      key: 'status', label: 'Status',
      render: r => (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`badge badge-${r.status}`}>{r.status}</span>
          {r.fee_enforced && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-red-500/10 border border-red-500/20 text-red-400">
              <ShieldOff size={9} /> Fee Absent
            </span>
          )}
        </div>
      )
    },
    {
      key: 'marked_by', label: 'Method',
      render: r => (
        <span className="text-xs text-slate-500 flex items-center gap-1">
          {r.marked_by === 'face_scan' ? <><Scan size={11} /> Face Scan</>
           : r.marked_by === 'fee_rule' ? <><ShieldOff size={11} className="text-red-400" /> Fee Rule</>
           : <><Hand size={11} /> Manual</>}
        </span>
      )
    },
    { key: 'timestamp', label: 'Time', render: r => <span className="text-xs text-slate-500">{r.timestamp ? new Date(r.timestamp).toLocaleTimeString() : '—'}</span> },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <CheckSquare size={22} className="text-accent-500" />
            Attendance
          </h1>
          <p className="page-subtitle">Mark and track daily attendance</p>
        </div>
        <div className="flex gap-2 flex-wrap self-start sm:self-auto">
          <button
            onClick={handleMarkFeeAbsents}
            disabled={markingFees}
            className="btn-secondary text-sm border-red-500/30 text-red-400 hover:bg-red-500/8">
            {markingFees
              ? <><div className="w-3.5 h-3.5 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" />Marking...</>
              : <><ShieldOff size={14} />Mark Fee Absents</>}
          </button>
          <button onClick={() => setShowRegisterModal(true)} className="btn-secondary text-sm">
            <Camera size={14} />
            Register Face
          </button>
        </div>
      </div>

      {/* Fee result banner */}
      {feeResult && (
        <div className="glass-card p-4 border-red-500/20 bg-red-500/5 flex items-start gap-3">
          <ShieldOff size={16} className="text-red-400 mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-red-400">
              Fee Absent — {feeResult.month}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {feeResult.marked_absent} marked absent · {feeResult.skipped} skipped (manual override)
            </p>
            {feeResult.students_marked?.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {feeResult.students_marked.slice(0, 10).map(s => (
                  <span key={s.id} className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-300">
                    {s.name}
                  </span>
                ))}
                {feeResult.students_marked.length > 10 && (
                  <span className="text-[10px] px-2 py-0.5 text-slate-400">+{feeResult.students_marked.length - 10} more</span>
                )}
              </div>
            )}
          </div>
          <button onClick={() => setFeeResult(null)} className="text-slate-400 hover:text-slate-200 shrink-0">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Stats */}
      {todayData && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard emoji="✅" label="Present"    value={todayData.present}      color="green"  />
          <StatCard emoji="❌" label="Absent"     value={todayData.absent}       color="red"    />
          <StatCard emoji="⏰" label="Late"       value={todayData.late}         color="yellow" />
          <StatCard emoji="🚫" label="Fee Absent" value={todayData.fee_absent}   color="red"    />
          <StatCard emoji="👥" label="Unmarked"   value={todayData.unmarked_count} color="purple" />
        </div>
      )}

      {/* Main Card */}
      <div className="glass-card p-0 overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-slate-100 dark:border-white/5 px-4 pt-4">
          {TABS.map(t => {
            const Icon = t.icon;
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 mr-1 transition-all duration-150 rounded-t-lg
                  ${tab === t.id
                    ? 'border-primary-500 text-primary-600 dark:text-primary-400 bg-primary-50/50 dark:bg-primary-500/8'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/4'
                  }`}>
                <Icon size={14} />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="p-5">
          {/* Face Scan Tab */}
          {tab === 'scan' && (
            <div className="space-y-4 max-w-lg">
              {/* Fee rule notice */}
              <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/6 border border-amber-500/20 text-xs text-amber-400/90">
                <ShieldOff size={13} className="mt-0.5 shrink-0" />
                Students with unpaid monthly fees will be automatically marked absent on face scan.
              </div>

              <div className="flex items-center gap-3">
                <button onClick={() => setCameraOn(!cameraOn)}
                  className={cameraOn ? 'btn-danger' : 'btn-primary'}>
                  {cameraOn ? <><Square size={14} />Stop Camera</> : <><Play size={14} />Start Camera</>}
                </button>
                {cameraOn && (
                  <button onClick={handleFaceScan} disabled={scanning} className="btn-success">
                    {scanning
                      ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Scanning...</>
                      : <><Scan size={14} />Scan Face</>}
                  </button>
                )}
              </div>

              {cameraOn && (
                <div className="relative rounded-2xl overflow-hidden ring-2 ring-primary-200 dark:ring-primary-800/40 w-full max-w-sm shadow-glass-md">
                  <Webcam ref={webcamRef} screenshotFormat="image/jpeg" className="w-full block"
                    videoConstraints={{ facingMode: 'user' }} />
                  {scanning && (
                    <div className="absolute inset-0 flex items-center justify-center"
                      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }}>
                      <div className="relative w-12 h-12">
                        <div className="absolute inset-0 rounded-full border-2 border-white/20" />
                        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-white animate-spin" />
                      </div>
                    </div>
                  )}
                  <div className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-primary-400 rounded-tl-lg opacity-60" />
                  <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-primary-400 rounded-tr-lg opacity-60" />
                  <div className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-primary-400 rounded-bl-lg opacity-60" />
                  <div className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-primary-400 rounded-br-lg opacity-60" />
                </div>
              )}

              {lastMatch && (
                <div className={`p-4 rounded-2xl border transition-all animate-scale-in ${
                  lastMatch.error
                    ? 'border-red-200/60 dark:border-red-500/20'
                    : lastMatch.fee_enforced
                      ? 'border-amber-200/60 dark:border-amber-500/20'
                      : 'border-emerald-200/60 dark:border-emerald-500/20'
                }`}
                  style={{ background: lastMatch.error ? 'rgba(239,68,68,0.06)' : lastMatch.fee_enforced ? 'rgba(245,158,11,0.06)' : 'rgba(16,185,129,0.06)' }}>
                  {lastMatch.error ? (
                    <div className="flex items-center gap-2">
                      <UserX size={18} className="text-red-500" />
                      <p className="text-red-700 dark:text-red-400 font-semibold text-sm">{lastMatch.error}</p>
                    </div>
                  ) : lastMatch.fee_enforced ? (
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <ShieldOff size={18} className="text-amber-400" />
                        <p className="text-amber-700 dark:text-amber-400 font-bold">{lastMatch.name}</p>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 font-bold">ABSENT</span>
                      </div>
                      <p className="text-slate-500 text-xs ml-7">Fee not paid — marked absent automatically</p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <UserCheck size={18} className="text-accent-500" />
                        <p className="text-accent-700 dark:text-accent-400 font-bold">{lastMatch.name}</p>
                      </div>
                      <p className="text-slate-500 text-xs capitalize ml-7">{lastMatch.type} · {lastMatch.status}</p>
                      {lastMatch.already_marked && <p className="text-slate-400 text-xs mt-1 ml-7">Already marked for today</p>}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Manual Tab */}
          {tab === 'manual' && (
            <div className="space-y-4 max-w-md">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 block">Person Type</label>
                <select className="input-field" value={manualForm.person_type}
                  onChange={e => setManualForm(p => ({ ...p, person_type: e.target.value, person_id: '' }))}>
                  <option value="student">Student</option>
                  <option value="coach">Coach</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 block">
                  {manualForm.person_type === 'student' ? 'Student' : 'Coach'} *
                </label>
                <select className="input-field" value={manualForm.person_id}
                  onChange={e => setManualForm(p => ({ ...p, person_id: e.target.value }))}>
                  <option value="">Select...</option>
                  {(manualForm.person_type === 'student' ? students : coaches).map(p => (
                    <option key={p.id} value={p.id}>{p.full_name} {p.student_id ? `(${p.student_id})` : ''}</option>
                  ))}
                </select>
              </div>

              {/* Fee status for selected student */}
              {manualForm.person_type === 'student' && manualForm.person_id && (
                <div className={`flex items-center gap-2 p-2.5 rounded-xl text-xs border ${
                  manualStudentFee === true
                    ? 'bg-emerald-500/6 border-emerald-500/20 text-emerald-400'
                    : manualStudentFee === false
                      ? 'bg-red-500/6 border-red-500/20 text-red-400'
                      : 'bg-slate-500/6 border-slate-500/20 text-slate-400'
                }`}>
                  {manualStudentFee === true
                    ? <><ShieldCheck size={13} /> Fee paid for this month</>
                    : manualStudentFee === false
                      ? <><ShieldOff size={13} /> Fee unpaid — marking present will add a warning</>
                      : <><ShieldOff size={13} /> Fee status unknown</>}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 block">Date</label>
                  <input type="date" className="input-field" value={manualForm.date}
                    onChange={e => setManualForm(p => ({ ...p, date: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 block">Status</label>
                  <select className="input-field" value={manualForm.status}
                    onChange={e => setManualForm(p => ({ ...p, status: e.target.value }))}>
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="late">Late</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 block">Notes</label>
                <input className="input-field" value={manualForm.notes}
                  onChange={e => setManualForm(p => ({ ...p, notes: e.target.value }))} placeholder="Optional notes..." />
              </div>
              <button onClick={handleManual} className="btn-primary">
                <CheckSquare size={15} />
                Mark Attendance
              </button>
            </div>
          )}

          {/* Records Tab */}
          {tab === 'records' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Today's Attendance — {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                </h3>
                <button onClick={fetchToday} className="btn-ghost text-xs">
                  <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                  Refresh
                </button>
              </div>
              <Table columns={markedColumns} data={todayData?.marked || []} loading={loading} emptyMsg="No attendance marked today" />

              {/* Unmarked students */}
              {todayData?.unmarked?.length > 0 && (
                <div className="mt-6">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                    Unmarked ({todayData.unmarked_count})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {todayData.unmarked.map(s => (
                      <span key={s.id}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border ${
                          s.fee_paid === false
                            ? 'bg-red-500/6 border-red-500/20 text-red-300'
                            : 'bg-slate-500/6 border-slate-500/20 text-slate-400'
                        }`}>
                        {s.full_name}
                        {s.fee_paid === false && <ShieldOff size={9} className="text-red-400" />}
                        {s.fee_paid === true  && <ShieldCheck size={9} className="text-emerald-400" />}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Register Face Modal */}
      <Modal isOpen={showRegisterModal} onClose={() => setShowRegisterModal(false)} title="Register Face" subtitle="Link a face to a student or coach">
        <div className="space-y-4">
          <p className="text-sm text-slate-500">Position the person's face in frame and click Register.</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2 block">Type</label>
              <select className="input-field" value={registerForm.type}
                onChange={e => setRegisterForm(p => ({ ...p, type: e.target.value, id: '' }))}>
                <option value="student">Student</option>
                <option value="coach">Coach</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2 block">Person</label>
              <select className="input-field" value={registerForm.id}
                onChange={e => setRegisterForm(p => ({ ...p, id: e.target.value }))}>
                <option value="">Select...</option>
                {(registerForm.type === 'student' ? students : coaches).map(p => (
                  <option key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </select>
            </div>
          </div>
          {!cameraOn && (
            <button onClick={() => setCameraOn(true)} className="btn-secondary w-full">
              <Camera size={14} />
              Start Camera
            </button>
          )}
          {cameraOn && (
            <div className="rounded-2xl overflow-hidden ring-1 ring-slate-200 dark:ring-white/10">
              <Webcam ref={webcamRef} screenshotFormat="image/jpeg" className="w-full block" />
            </div>
          )}
          <div className="flex gap-3">
            <button onClick={handleRegisterFace} className="btn-primary flex-1">
              <Camera size={14} />
              Register Face
            </button>
            <button onClick={() => setShowRegisterModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
