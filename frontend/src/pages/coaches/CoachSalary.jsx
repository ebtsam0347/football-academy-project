import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { coachesAPI } from '../../services/api';
import Table from '../../components/Table';
import Modal from '../../components/Modal';
import toast from 'react-hot-toast';
import { ArrowLeft, DollarSign, Download, CalendarDays, Minus, FileText } from 'lucide-react';

export default function CoachSalary() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [coach, setCoach] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPayModal, setShowPayModal] = useState(false);
  const [payForm, setPayForm] = useState({ month: '', deductions: '0', notes: '' });
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    Promise.all([coachesAPI.get(id), coachesAPI.salary(id)])
      .then(([c, s]) => { setCoach(c.data); setRecords(s.data.results || s.data); })
      .catch(() => toast.error('Failed to load salary data'))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePay = async () => {
    if (!payForm.month) { toast.error('Select a month'); return; }
    setPaying(true);
    try {
      await coachesAPI.paySalary(id, {
        coach_id: id,
        month: payForm.month + '-01',
        deductions: payForm.deductions,
        notes: payForm.notes,
      });
      toast.success('Salary paid successfully');
      const s = await coachesAPI.salary(id);
      setRecords(s.data.results || s.data);
      setShowPayModal(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to process salary');
    } finally {
      setPaying(false);
    }
  };

  const handleSlip = async (month) => {
    try {
      const res = await coachesAPI.salarySlip(id, month);
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank');
    } catch { toast.error('Failed to generate slip'); }
  };

  const net = parseFloat(coach?.monthly_salary || 0) - parseFloat(payForm.deductions || 0);

  const columns = [
    { key: 'month_display', label: 'Month' },
    { key: 'base_salary', label: 'Base Salary', render: r => <span className="font-semibold">${parseFloat(r.base_salary).toLocaleString()}</span> },
    { key: 'deductions', label: 'Deductions', render: r => <span className="text-red-500">-${parseFloat(r.deductions).toLocaleString()}</span> },
    { key: 'net_salary', label: 'Net Salary', render: r => <span className="font-bold text-accent-600 dark:text-accent-400">${parseFloat(r.net_salary).toLocaleString()}</span> },
    {
      key: 'status', label: 'Status',
      render: r => <span className={`badge badge-${r.status}`}>{r.status}</span>
    },
    { key: 'paid_date', label: 'Paid Date', render: r => <span className="text-xs text-slate-500">{r.paid_date || '—'}</span> },
    {
      key: 'actions', label: '',
      render: r => r.status === 'paid' ? (
        <button onClick={() => handleSlip(r.month?.slice(0, 7))}
          className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition-all"
          title="Download Slip">
          <Download size={14} />
        </button>
      ) : null
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-primary-100" />
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary-500 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/coaches')}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-white dark:hover:bg-white/8 dark:text-slate-400 dark:hover:text-white border border-slate-200 dark:border-white/10 transition-all"
        >
          <ArrowLeft size={17} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="page-title truncate">{coach?.full_name}</h1>
          <p className="page-subtitle">Salary Management</p>
        </div>
        <button onClick={() => setShowPayModal(true)} className="btn-success flex-shrink-0">
          <DollarSign size={15} />
          Pay Salary
        </button>
      </div>

      {/* Summary Card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Monthly Salary</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">${parseFloat(coach?.monthly_salary || 0).toLocaleString()}</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Records</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{records.length}</p>
        </div>
        <div className="glass-card p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Paid Records</p>
          <p className="text-2xl font-bold text-accent-600 dark:text-accent-400">{records.filter(r => r.status === 'paid').length}</p>
        </div>
      </div>

      <div className="glass-card p-0 overflow-hidden">
        <div className="px-4 pt-4 pb-0">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 mb-4">
            <FileText size={14} />
            Salary History
          </h3>
        </div>
        <div className="p-4">
          <Table columns={columns} data={records} loading={false} emptyMsg="No salary records yet" />
        </div>
      </div>

      <Modal isOpen={showPayModal} onClose={() => setShowPayModal(false)} title="Process Salary Payment" subtitle={coach?.full_name}>
        <div className="space-y-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
              <CalendarDays size={11} />
              Month <span className="text-red-400">*</span>
            </label>
            <input type="month" className="input-field"
              value={payForm.month}
              onChange={e => setPayForm(p => ({ ...p, month: e.target.value }))} />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
              <Minus size={11} />
              Deductions ($)
            </label>
            <input type="number" className="input-field" min="0" step="0.01"
              value={payForm.deductions}
              onChange={e => setPayForm(p => ({ ...p, deductions: e.target.value }))} />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
              <FileText size={11} />
              Notes
            </label>
            <textarea className="input-field resize-none" rows={2}
              value={payForm.notes}
              onChange={e => setPayForm(p => ({ ...p, notes: e.target.value }))} />
          </div>

          {/* Net calculation */}
          <div className="rounded-2xl p-4"
            style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.12)' }}>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">Base Salary</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">${parseFloat(coach?.monthly_salary || 0).toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between text-sm mt-1">
              <span className="text-slate-600 dark:text-slate-400">Deductions</span>
              <span className="font-semibold text-red-500">-${parseFloat(payForm.deductions || 0).toLocaleString()}</span>
            </div>
            <div className="h-px bg-slate-200 dark:bg-white/10 my-2" />
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Net Payable</span>
              <span className="text-lg font-bold text-accent-600 dark:text-accent-400">${Math.max(0, net).toLocaleString()}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={handlePay} disabled={paying} className="btn-success flex-1">
              {paying ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <DollarSign size={15} />
                  Confirm Payment
                </>
              )}
            </button>
            <button onClick={() => setShowPayModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
