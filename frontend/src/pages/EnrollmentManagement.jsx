import { useState, useEffect, useCallback } from 'react';
import { enrollmentAPI } from '../services/api';
import StatCard from '../components/StatCard';
import { Search, Filter, ClipboardList, Users, CheckCircle, Clock, AlertCircle, RefreshCw } from 'lucide-react';

const STATUS_OPTS = [
  { value: '',                   label: 'All Statuses' },
  { value: 'payment_pending',    label: 'Payment Pending' },
  { value: 'under_verification', label: 'Under Verification' },
  { value: 'active',             label: 'Active' },
  { value: 'rejected',           label: 'Rejected' },
];

const STATUS_BADGE = {
  payment_pending:    'bg-yellow-100 dark:bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-500/20',
  under_verification: 'bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/20',
  active:             'bg-green-100 dark:bg-green-500/15 text-green-700 dark:text-green-400 border-green-200 dark:border-green-500/20',
  rejected:           'bg-red-100 dark:bg-red-500/15 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20',
};

function DetailModal({ enrollment, onClose, onStatusChange }) {
  const [newStatus, setNewStatus] = useState(enrollment.status);
  const [notes,     setNotes]     = useState(enrollment.admin_notes || '');
  const [reason,    setReason]    = useState(enrollment.rejection_reason || '');
  const [saving,    setSaving]    = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await enrollmentAPI.adminSetStatus(enrollment.id, { status: newStatus, admin_notes: notes, rejection_reason: reason });
      onStatusChange();
      onClose();
    } catch (e) {
      alert(e.response?.data?.error || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const e = enrollment;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0f1420] border border-gray-200 dark:border-white/10 shadow-2xl"
        onClick={ev => ev.stopPropagation()}>

        <div className="p-6 border-b border-gray-100 dark:border-white/8 flex items-center justify-between">
          <div>
            <div className="font-mono text-xs text-slate-400 dark:text-white/40">{e.application_number}</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white">{e.full_name}</div>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 dark:text-white/50 transition-colors">
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Personal */}
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Personal Details</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Father', e.father_name], ['Phone', e.phone], ['Email', e.email || '—'],
                ['City', e.city], ['Gender', e.gender === 'M' ? 'Male' : 'Female'],
                ['Age', e.age], ['CNIC', e.cnic],
              ].map(([k, v]) => (
                <div key={k}>
                  <span className="text-slate-400 dark:text-white/40">{k}: </span>
                  <span className="text-slate-700 dark:text-white/70">{v}</span>
                </div>
              ))}
              <div className="col-span-2">
                <span className="text-slate-400 dark:text-white/40">Address: </span>
                <span className="text-slate-700 dark:text-white/70">{e.address}, {e.city}</span>
              </div>
            </div>
          </div>

          {/* Payments */}
          {e.payments?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Payments</p>
              {e.payments.map(p => (
                <div key={p.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/3 border border-slate-100 dark:border-white/8 mb-2">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">{p.payment_method?.replace('_', ' ').toUpperCase()}</div>
                    <div className="text-xs text-slate-400 dark:text-white/40">
                      {p.transaction_id ? `TXN: ${p.transaction_id}` : 'No TXN'} · {p.amount ? `Rs. ${p.amount}` : 'Amount not set'}
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_BADGE[p.status] || ''}`}>
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Status update */}
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Update Status</p>
            <select value={newStatus} onChange={e => setNewStatus(e.target.value)} className="input-field mb-3">
              {STATUS_OPTS.filter(o => o.value).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)}
              placeholder="Admin notes..." className="input-field resize-none mb-3" />
            {newStatus === 'rejected' && (
              <textarea rows={2} value={reason} onChange={e => setReason(e.target.value)}
                placeholder="Rejection reason (shown to applicant)..."
                className="input-field resize-none border-red-300 dark:border-red-500/20 mb-3" />
            )}
            <button onClick={save} disabled={saving} className="btn-primary w-full justify-center">
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : 'Update Status'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EnrollmentManagement() {
  const [enrollments, setEnrollments] = useState([]);
  const [stats,       setStats]       = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [statusFilter, setFilter]     = useState('');
  const [selected,    setSelected]    = useState(null);
  const [detailData,  setDetailData]  = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, statsRes] = await Promise.all([
        enrollmentAPI.adminList({ status: statusFilter || undefined, search: search || undefined }),
        enrollmentAPI.adminStats(),
      ]);
      const raw = listRes.data;
      setEnrollments(Array.isArray(raw) ? raw : raw.results ?? []);
      setStats(statsRes.data);
    } catch { } finally { setLoading(false); }
  }, [statusFilter, search]);

  useEffect(() => { load(); }, [load]);

  const openDetail = async (id) => {
    setSelected(id);
    try {
      const { data } = await enrollmentAPI.adminDetail(id);
      setDetailData(data);
    } catch { setDetailData(null); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="page-title flex items-center gap-2">
          <ClipboardList size={22} className="text-primary-500" />
          Enrollment Management
        </h1>
        <p className="page-subtitle">Review and manage all enrollment applications</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard icon={Users}       label="Total"              value={stats.total}               color="blue" />
          <StatCard icon={Clock}       label="Pay. Pending"       value={stats.payment_pending}      color="yellow" />
          <StatCard icon={AlertCircle} label="Under Verification" value={stats.under_verification}   color="purple" />
          <StatCard icon={CheckCircle} label="Active"             value={stats.active}               color="green" />
        </div>
      )}

      {/* Filters */}
      <div className="glass-card p-0 overflow-hidden">
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-slate-100 dark:border-white/5">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && load()}
              placeholder="Search by name or application number..."
              className="input-field pl-9" />
          </div>
          <div className="relative">
            <Filter size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select value={statusFilter} onChange={e => setFilter(e.target.value)} className="input-field pl-8 sm:w-52">
              {STATUS_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <button onClick={load} className="btn-primary">
            <Search size={14} />
            Search
          </button>
          <button onClick={load} className="btn-ghost text-sm">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-slate-100 dark:border-white/5">
              <tr>
                {['App #', 'Name', 'Phone', 'City', 'Age', 'Status', 'Payment', 'Date', ''].map(h => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-slate-100 dark:border-white/5">
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j} className="table-cell">
                        <div className="skeleton h-4 rounded" style={{ width: `${60 + Math.random() * 40}%` }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : enrollments.length === 0 ? (
                <tr>
                  <td colSpan={9} className="table-cell text-center py-12 text-slate-400 dark:text-slate-500">No applications found</td>
                </tr>
              ) : (
                enrollments.map(e => (
                  <tr key={e.id} className="table-row">
                    <td className="table-cell font-mono text-xs text-slate-500 dark:text-slate-400">{e.application_number}</td>
                    <td className="table-cell font-semibold text-slate-900 dark:text-white">{e.full_name}</td>
                    <td className="table-cell text-slate-600 dark:text-white/60">{e.phone}</td>
                    <td className="table-cell text-slate-600 dark:text-white/60">{e.city}</td>
                    <td className="table-cell text-slate-600 dark:text-white/60">{e.age}</td>
                    <td className="table-cell">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_BADGE[e.status] || 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-white/50 border-slate-200 dark:border-white/8'}`}>
                        {e.status?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="table-cell">
                      {e.latest_payment_status
                        ? <span className={`text-xs font-medium ${
                            e.latest_payment_status === 'approved' ? 'text-emerald-600 dark:text-emerald-400'
                            : e.latest_payment_status === 'rejected' ? 'text-red-600 dark:text-red-400'
                            : 'text-amber-600 dark:text-amber-400'
                          }`}>
                            {e.latest_payment_status}
                          </span>
                        : <span className="text-slate-300 dark:text-white/20 text-xs">—</span>}
                    </td>
                    <td className="table-cell text-xs text-slate-400">{new Date(e.created_at).toLocaleDateString()}</td>
                    <td className="table-cell">
                      <button onClick={() => openDetail(e.id)} className="btn-ghost text-xs py-1 px-3">
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && detailData && (
        <DetailModal
          enrollment={detailData}
          onClose={() => { setSelected(null); setDetailData(null); }}
          onStatusChange={load}
        />
      )}
    </div>
  );
}
