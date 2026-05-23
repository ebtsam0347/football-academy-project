import { useState, useEffect, useCallback } from 'react';
import { enrollmentAPI } from '../services/api';
import { CreditCard, Clock, CheckCircle, Eye, RefreshCw } from 'lucide-react';
import StatCard from '../components/StatCard';

const PAYMENT_STATUS = {
  pending:            'bg-yellow-100 dark:bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-500/20',
  under_verification: 'bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/20',
  approved:           'bg-green-100 dark:bg-green-500/15 text-green-700 dark:text-green-400 border-green-200 dark:border-green-500/20',
  rejected:           'bg-red-100 dark:bg-red-500/15 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20',
};

const METHOD_ICON  = { cash: '💵', bank_transfer: '🏦' };
const METHOD_LABEL = { cash: 'Cash', bank_transfer: 'Online Transfer' };

function PaymentCard({ payment, onRefresh }) {
  const [notes,   setNotes]   = useState('');
  const [acting,  setActing]  = useState(false);
  const [imgOpen, setImgOpen] = useState(false);

  const act = async (action) => {
    setActing(true);
    try {
      await enrollmentAPI.paymentAction(payment.id, { action, admin_notes: notes });
      onRefresh();
    } catch (e) {
      alert(e.response?.data?.error || 'Action failed');
    } finally {
      setActing(false);
    }
  };

  const p = payment;
  const isCash = p.payment_method === 'cash';
  const canAct  = p.status !== 'approved' && p.status !== 'rejected';

  return (
    <div className="glass-card p-5 hover:shadow-glass-md transition-all duration-300 hover:-translate-y-0.5">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="font-mono text-xs text-slate-400 dark:text-slate-500">
            {p.enrollment_detail?.application_number || `#${p.enrollment}`}
          </div>
          <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
            {p.enrollment_detail?.full_name || 'Applicant'}
          </div>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${PAYMENT_STATUS[p.status] || ''}`}>
          {p.status?.replace('_', ' ')}
        </span>
      </div>

      {/* Payment meta */}
      <div className="flex items-center gap-3 mb-3 p-3 rounded-xl bg-slate-50 dark:bg-white/3 border border-slate-100 dark:border-white/8">
        <span className="text-xl">{METHOD_ICON[p.payment_method] || '💳'}</span>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-slate-900 dark:text-white text-sm">{METHOD_LABEL[p.payment_method] || p.payment_method}</div>
          <div className="text-xs text-slate-400">
            {p.amount ? `Rs. ${p.amount}` : 'Amount not set'}
            {p.transaction_id ? ` · TXN: ${p.transaction_id}` : ''}
          </div>
        </div>
        <div className="text-xs text-slate-400 text-right shrink-0">
          {new Date(p.submitted_at).toLocaleDateString('en-PK')}
        </div>
      </div>

      {/* Cash badge */}
      {isCash && p.status === 'pending' && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-500/8 border border-amber-200 dark:border-amber-500/20 mb-3">
          <span className="text-amber-500 text-sm">⚠</span>
          <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">Cash payment — verify in person before approving</span>
        </div>
      )}

      {/* Payment proof */}
      {p.payment_proof && (
        <>
          <button onClick={() => setImgOpen(true)}
            className="flex items-center gap-2 text-xs text-primary-600 dark:text-primary-400 hover:underline mb-3">
            <Eye size={12} />
            View Payment Proof
          </button>
          {imgOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80" onClick={() => setImgOpen(false)}>
              <img
                src={p.payment_proof?.startsWith('http') ? p.payment_proof : `${process.env.REACT_APP_MEDIA_URL || 'http://localhost:8000'}${p.payment_proof}`}
                alt="Payment proof"
                className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl object-contain"
                onClick={e => e.stopPropagation()}
              />
            </div>
          )}
        </>
      )}

      {p.admin_notes && (
        <div className="text-xs text-slate-500 dark:text-slate-400 mb-3 p-2 rounded-lg bg-slate-50 dark:bg-white/3 border border-slate-100 dark:border-white/8">
          Admin note: {p.admin_notes}
        </div>
      )}

      {/* Actions */}
      {canAct && (
        <div className="space-y-2.5 border-t border-slate-100 dark:border-white/8 pt-3">
          <input value={notes} onChange={e => setNotes(e.target.value)}
            placeholder="Admin note (optional)" className="input-field text-sm" />
          <div className="flex gap-2">
            {isCash && p.status === 'pending' && (
              <button onClick={() => act('verify')} disabled={acting}
                className="flex-1 py-2 rounded-xl text-xs font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400
                           hover:bg-blue-100 dark:hover:bg-blue-500/25 border border-blue-200 dark:border-blue-500/20 transition-all disabled:opacity-50">
                Mark Verifying
              </button>
            )}
            <button onClick={() => act('approve')} disabled={acting}
              className="flex-1 py-2 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400
                         hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-200 dark:border-emerald-500/20 transition-all disabled:opacity-50">
              {acting ? '...' : 'Approve → Activate ✓'}
            </button>
            <button onClick={() => act('reject')} disabled={acting}
              className="flex-1 py-2 rounded-xl text-xs font-semibold bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-400
                         hover:bg-red-100 dark:hover:bg-red-500/25 border border-red-200 dark:border-red-500/20 transition-all disabled:opacity-50">
              Reject ✕
            </button>
          </div>
        </div>
      )}

      {/* Approved state */}
      {p.status === 'approved' && (
        <div className="border-t border-slate-100 dark:border-white/8 pt-3 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
          <CheckCircle size={15} /> Payment approved — student is now ACTIVE
        </div>
      )}
    </div>
  );
}

export default function PaymentApprovals() {
  const [payments, setPayments] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await enrollmentAPI.paymentList(filter ? { status: filter } : {});
      setPayments(Array.isArray(data) ? data : data.results ?? []);
    } catch { } finally { setLoading(false); }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const pending   = payments.filter(p => p.status === 'pending').length;
  const verifying = payments.filter(p => p.status === 'under_verification').length;
  const approved  = payments.filter(p => p.status === 'approved').length;

  const FILTERS = [
    ['', 'All'],
    ['pending', 'Cash Pending'],
    ['under_verification', 'Online — Verifying'],
    ['approved', 'Approved'],
    ['rejected', 'Rejected'],
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <CreditCard size={22} className="text-primary-500" />
            Payment Approvals
          </h1>
          <p className="page-subtitle">Review and approve enrollment fee payments — approving activates the student</p>
        </div>
        <button onClick={load} className="btn-ghost text-sm self-start">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard icon={Clock}        label="Cash Pending" value={pending}   color="yellow" />
        <StatCard icon={Eye}          label="Verifying"    value={verifying}  color="blue" />
        <StatCard icon={CheckCircle}  label="Approved"     value={approved}   color="green" />
      </div>

      {/* Workflow note */}
      <div className="alert-info">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(99,102,241,0.1)' }}>
          <CreditCard size={14} className="text-primary-500" />
        </div>
        <p className="text-sm text-primary-700 dark:text-primary-300">
          <strong>Approval = Activation.</strong> When you approve a payment, the student immediately becomes <strong>Active</strong> and a student record is created automatically.
        </p>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {FILTERS.map(([v, l]) => (
          <button key={v} onClick={() => setFilter(v)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              filter === v
                ? 'btn-primary'
                : 'bg-white/80 dark:bg-white/5 text-slate-600 dark:text-white/50 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/8 hover:border-slate-300 dark:hover:border-white/15'
            }`}>
            {l}
          </button>
        ))}
      </div>

      {/* Cards */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass-card p-5 h-48 animate-pulse" />
          ))}
        </div>
      ) : payments.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <CreditCard size={36} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-slate-500 font-medium">No payments for this filter</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {payments.map(p => <PaymentCard key={p.id} payment={p} onRefresh={load} />)}
        </div>
      )}
    </div>
  );
}
