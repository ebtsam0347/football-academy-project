import React, { useState, useEffect, useCallback } from 'react';
import { subscriptionsAPI, feesAPI } from '../../services/api';
import Modal from '../../components/Modal';
import toast from 'react-hot-toast';
import {
  RefreshCw, Zap, CreditCard, Search, X,
  ChevronRight, Calendar, CheckCircle2, Clock, AlertCircle,
} from 'lucide-react';

/* ── shared status config ── */
const STATUS = {
  paid:          { label: 'Paid',          dot: 'bg-emerald-500', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' },
  pending:       { label: 'Pending',       dot: 'bg-amber-400',   cls: 'bg-amber-500/15  text-amber-400  border-amber-500/25'  },
  overdue:       { label: 'Overdue',       dot: 'bg-red-500',     cls: 'bg-red-500/15    text-red-400    border-red-500/25'    },
  waived:        { label: 'Waived',        dot: 'bg-slate-500',   cls: 'bg-slate-500/15  text-slate-400  border-slate-500/25'  },
  not_generated: { label: 'Not Generated', dot: 'bg-slate-400',   cls: 'bg-slate-500/10  text-slate-500  border-slate-500/20'  },
  no_enrollment: { label: 'No Enrollment', dot: 'bg-slate-300',   cls: 'bg-slate-500/8   text-slate-500  border-slate-500/15'  },
};

function Badge({ status }) {
  const c = STATUS[status] || STATUS.not_generated;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${c.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
}

function MonthGrid({ history }) {
  if (!history?.length) return <div className="text-xs text-slate-400 italic">No history yet.</div>;
  const sorted = [...history].sort((a, b) => a.month.localeCompare(b.month));
  return (
    <div className="flex flex-wrap gap-1.5">
      {sorted.map(s => {
        const c = STATUS[s.status] || STATUS.pending;
        const lbl = new Date(s.month + 'T00:00:00').toLocaleDateString('en', { month: 'short', year: '2-digit' });
        return (
          <div key={s.id}
            title={`${s.month_display}: ${c.label}${s.paid_at ? ' · ' + new Date(s.paid_at).toLocaleDateString() : ''}`}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-default select-none ${c.cls}`}>
            {lbl}
          </div>
        );
      })}
    </div>
  );
}

/* ── Pay modal (inline, student-aware) ── */
function PayModal({ row, onPaid, onClose }) {
  const [subData, setSubData]   = useState(null);
  const [loading, setLoading]   = useState(true);
  const [payMode, setPayMode]   = useState('cash');
  const [txRef, setTxRef]       = useState('');
  const [busy, setBusy]         = useState(false);

  useEffect(() => {
    if (!row) return;
    setLoading(true);
    subscriptionsAPI.status({ student_id: row.student_pk })
      .then(r => setSubData(r.data))
      .catch(() => toast.error('Failed to load subscription'))
      .finally(() => setLoading(false));
  }, [row]);

  if (!row) return null;

  const curr = subData?.current_month;

  const handlePay = async () => {
    setBusy(true);
    try {
      if (curr?.id && curr?.status !== 'paid') {
        // Pay via subscription endpoint → creates Payment + marks subscription
        await subscriptionsAPI.pay(curr.id, { payment_mode: payMode, notes: txRef });
      } else {
        // No subscription yet → use initiate_payment (which auto-creates subscription)
        await feesAPI.initiate({
          student_id:    row.student_pk,
          payment_mode:  payMode,
          month:         new Date().toISOString().slice(0, 7) + '-01',
          custom_amount: row.monthly_fee,
          notes:         txRef,
        });
      }
      toast.success('Payment recorded & subscription updated!');
      onPaid();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Payment failed');
    } finally {
      setBusy(false);
    }
  };

  const isAlreadyPaid = curr?.status === 'paid';
  const today = new Date();
  const monthLabel = today.toLocaleDateString('en', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-4 text-sm">
      {/* Student info */}
      <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-white/4 border border-slate-200 dark:border-white/8">
        {row.photo
          ? <img src={row.photo} alt="" className="w-10 h-10 rounded-full object-cover ring-2 ring-primary-500/20" />
          : <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white bg-gradient-to-br from-primary-500 to-violet-600">
              {row.student_name?.[0]}
            </div>}
        <div>
          <div className="font-bold text-slate-800 dark:text-white">{row.student_name}</div>
          <div className="text-xs text-slate-500 font-mono">{row.student_id} · {row.program || 'No program'}</div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-6 justify-center text-slate-400">
          <RefreshCw size={16} className="animate-spin" /> Loading subscription…
        </div>
      ) : (
        <>
          {/* Subscription status */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/4 border border-slate-200 dark:border-white/8 text-center">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Start</div>
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {subData?.subscription_start
                  ? new Date(subData.subscription_start).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })
                  : '—'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/4 border border-slate-200 dark:border-white/8 text-center">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Paid Until</div>
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {subData?.subscription_end
                  ? new Date(subData.subscription_end).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })
                  : '—'}
              </div>
            </div>
            <div className={`p-3 rounded-xl border text-center ${
              subData?.is_active
                ? 'bg-emerald-500/8 border-emerald-500/20'
                : 'bg-amber-500/8 border-amber-500/20'
            }`}>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Days Left</div>
              <div className={`text-lg font-black ${subData?.is_active ? 'text-emerald-500' : 'text-amber-500'}`}>
                {subData?.days_remaining ?? '—'}
              </div>
            </div>
          </div>

          {/* Month grid */}
          <div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-2">Payment History</div>
            <MonthGrid history={subData?.history} />
          </div>

          {/* Current month action */}
          <div className={`p-4 rounded-xl border ${
            isAlreadyPaid
              ? 'bg-emerald-500/8 border-emerald-500/20'
              : 'bg-amber-500/8 border-amber-500/20'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200 text-sm">{monthLabel}</span>
              <Badge status={curr?.status || 'not_generated'} />
            </div>
            <div className="text-xs text-slate-500 mb-3">
              Amount: <span className="font-bold text-slate-700 dark:text-slate-300">
                PKR {(row.monthly_fee || 0).toLocaleString()}
              </span>
            </div>

            {isAlreadyPaid ? (
              <div className="flex items-center gap-2 text-emerald-500 text-xs font-semibold">
                <CheckCircle2 size={14} />
                Paid on {new Date(curr.paid_at).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })}
              </div>
            ) : !row.enrollment_id ? (
              <div className="text-xs text-amber-500">
                ⚠ No active enrollment found. Enroll student first to track subscription.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <select
                    value={payMode}
                    onChange={e => setPayMode(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-700 dark:text-white text-xs focus:outline-none focus:border-primary-500">
                    <option value="cash">💵 Cash</option>
                    <option value="bank_transfer">🏦 Online Transfer</option>
                  </select>
                  {payMode === 'bank_transfer' && (
                    <input
                      placeholder="Transaction ref…"
                      value={txRef}
                      onChange={e => setTxRef(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-700 dark:text-white text-xs focus:outline-none focus:border-primary-500" />
                  )}
                </div>
                <button
                  onClick={handlePay}
                  disabled={busy}
                  className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold transition-all disabled:opacity-50">
                  {busy ? 'Processing…' : `Record Payment · PKR ${(row.monthly_fee || 0).toLocaleString()}`}
                </button>
              </div>
            )}
          </div>

          {/* Full history table */}
          {subData?.history?.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-white/8 overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-white/4 text-slate-500 text-[10px] uppercase tracking-wider">
                    <th className="px-3 py-2 text-left font-semibold">Month</th>
                    <th className="px-3 py-2 text-left font-semibold">Amount</th>
                    <th className="px-3 py-2 text-left font-semibold">Status</th>
                    <th className="px-3 py-2 text-left font-semibold">Paid On</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {[...subData.history].sort((a, b) => b.month.localeCompare(a.month)).map(s => (
                    <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-white/3">
                      <td className="px-3 py-2 font-medium text-slate-700 dark:text-slate-300">{s.month_display}</td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-400">PKR {parseFloat(s.amount).toLocaleString()}</td>
                      <td className="px-3 py-2"><Badge status={s.status} /></td>
                      <td className="px-3 py-2 text-slate-500">
                        {s.paid_at ? new Date(s.paid_at).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ── Main Subscriptions page ── */
export default function Subscriptions() {
  const [rows, setRows]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [generating, setGen]    = useState(false);
  const [search, setSearch]     = useState('');
  const [filter, setFilter]     = useState('all');
  const [activeRow, setActive]  = useState(null);   // row object for modal

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const r = await subscriptionsAPI.list();
      setRows(Array.isArray(r.data) ? r.data : []);
    } catch {
      toast.error('Failed to load subscriptions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleGenerate = async () => {
    setGen(true);
    try {
      const r = await subscriptionsAPI.generate();
      toast.success(`Generated ${r.data.generated} subscription(s) for ${r.data.month}`);
      fetchData();
    } catch {
      toast.error('Failed to generate');
    } finally {
      setGen(false);
    }
  };

  const handlePaid = () => {
    setActive(null);
    fetchData();
  };

  const filtered = rows.filter(r => {
    const q = search.toLowerCase();
    const matchSearch = !search
      || r.student_name?.toLowerCase().includes(q)
      || r.student_id?.toLowerCase().includes(q)
      || r.program?.toLowerCase().includes(q);
    const matchFilter =
      filter === 'all'
      || (filter === 'paid'         && r.current_status === 'paid')
      || (filter === 'pending'      && ['pending', 'not_generated'].includes(r.current_status))
      || (filter === 'overdue'      && r.current_status === 'overdue')
      || (filter === 'no_enrollment' && r.current_status === 'no_enrollment');
    return matchSearch && matchFilter;
  });

  const totalPaid    = rows.filter(r => r.current_status === 'paid').length;
  const totalPending = rows.filter(r => !['paid', 'waived', 'no_enrollment'].includes(r.current_status)).length;
  const rate         = rows.length ? Math.round((totalPaid / rows.length) * 100) : 0;
  const collected    = rows.filter(r => r.current_status === 'paid').reduce((s, r) => s + (r.monthly_fee || 0), 0);
  const monthLabel   = new Date().toLocaleDateString('en', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Calendar size={22} className="text-violet-500" />
            Monthly Subscriptions
          </h1>
          <p className="page-subtitle">{monthLabel} · Recurring fee tracker</p>
        </div>
        <button onClick={handleGenerate} disabled={generating} className="btn-primary self-start sm:self-auto">
          <Zap size={15} className={generating ? 'animate-pulse' : ''} />
          {generating ? 'Generating…' : 'Generate This Month'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Students', value: rows.length,  color: 'text-slate-800 dark:text-white',            bg: 'bg-slate-50 dark:bg-white/4' },
          { label: 'Paid',            value: totalPaid,    color: 'text-emerald-600 dark:text-emerald-400',    bg: 'bg-emerald-50 dark:bg-emerald-500/8' },
          { label: 'Pending',         value: totalPending, color: 'text-amber-600 dark:text-amber-400',        bg: 'bg-amber-50 dark:bg-amber-500/8' },
          { label: 'Collection Rate', value: `${rate}%`,   color: 'text-violet-600 dark:text-violet-400',      bg: 'bg-violet-50 dark:bg-violet-500/8' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} border border-slate-200 dark:border-white/8 rounded-2xl p-4`}>
            <div className="text-xs text-slate-500 mb-1">{s.label}</div>
            <div className={`text-2xl font-black ${s.color}`}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="glass-card p-4 flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center">
          <CreditCard size={18} className="text-emerald-500" />
        </div>
        <div>
          <div className="text-xs text-slate-500">Collected — {monthLabel}</div>
          <div className="text-xl font-black text-slate-900 dark:text-white">
            PKR {collected.toLocaleString()}
          </div>
        </div>
        <div className="ml-auto text-xs text-slate-400">{totalPaid} of {rows.length} students</div>
      </div>

      {/* Table */}
      <div className="glass-card p-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-white/5">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input type="text" placeholder="Search by name, ID or program…" value={search}
              onChange={e => setSearch(e.target.value)} className="input-field pl-8 w-full" />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                <X size={13} />
              </button>
            )}
          </div>
          {['all', 'paid', 'pending', 'overdue'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                filter === f
                  ? 'bg-primary-500 text-white'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10'
              }`}>
              {f}
            </button>
          ))}
          <button onClick={fetchData} className="btn-ghost text-sm ml-auto">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-slate-400">
              <RefreshCw size={20} className="animate-spin mr-2" /> Loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-14 text-slate-400">
              <Calendar size={32} className="mx-auto mb-3 opacity-30" />
              <div className="text-sm">
                {rows.length === 0
                  ? 'No active students found.'
                  : 'No results match your filters.'}
              </div>
              {rows.length === 0 && (
                <div className="text-xs mt-1">Click "Generate This Month" to create subscription records.</div>
              )}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-white/3 text-slate-500 text-[11px] uppercase tracking-wider">
                  <th className="px-4 py-3 text-left font-semibold">Student</th>
                  <th className="px-4 py-3 text-left font-semibold">Program</th>
                  <th className="px-4 py-3 text-left font-semibold">Monthly Fee</th>
                  <th className="px-4 py-3 text-left font-semibold">{monthLabel}</th>
                  <th className="px-4 py-3 text-left font-semibold">Days Left</th>
                  <th className="px-4 py-3 text-left font-semibold">History</th>
                  <th className="px-4 py-3 text-left font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {filtered.map(r => (
                  <tr key={r.student_pk} className="hover:bg-slate-50 dark:hover:bg-white/3 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {r.photo
                          ? <img src={r.photo} alt="" className="w-8 h-8 rounded-lg object-cover" />
                          : <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white bg-gradient-to-br from-primary-500 to-violet-600">
                              {r.student_name?.[0]}
                            </div>}
                        <div>
                          <div className="font-semibold text-slate-800 dark:text-slate-200 leading-tight">{r.student_name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{r.student_id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{r.program || <span className="text-slate-300 dark:text-slate-600 italic">—</span>}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-white">
                      PKR {(r.monthly_fee || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3"><Badge status={r.current_status} /></td>
                    <td className="px-4 py-3">
                      {r.current_status === 'paid' ? (
                        <span className={`font-bold text-sm ${(r.days_remaining ?? 99) <= 5 ? 'text-amber-500' : 'text-emerald-500'}`}>
                          {r.days_remaining}d
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-semibold text-emerald-500">{r.months_paid}✓</span>
                      <span className="text-slate-300 dark:text-slate-600 mx-1">/</span>
                      <span className="text-xs font-semibold text-amber-500">{r.months_pending}⏳</span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setActive(r)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          r.current_status === 'paid'
                            ? 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                            : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                        }`}>
                        {r.current_status === 'paid'
                          ? <><ChevronRight size={12} /> View</>
                          : <><CreditCard size={12} /> Pay</>}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Pay / Detail modal */}
      <Modal
        isOpen={!!activeRow}
        onClose={() => setActive(null)}
        title={activeRow ? `${activeRow.student_name} · ${activeRow.student_id}` : ''}
        size="xl">
        <PayModal row={activeRow} onPaid={handlePaid} onClose={() => setActive(null)} />
      </Modal>
    </div>
  );
}
