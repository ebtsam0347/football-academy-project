import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { feesAPI, invoicesAPI } from '../../services/api';
import Table from '../../components/Table';
import StatCard from '../../components/StatCard';
import Modal from '../../components/Modal';
import FeeSlip from './FeeSlip';
import toast from 'react-hot-toast';
import { DollarSign, FileText, Clock, RefreshCw, Filter, Plus, Banknote, Search, Receipt, CheckCircle, Calendar } from 'lucide-react';

export default function FeeManagement() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('payments');
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pending, setPending] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterMonth, setFilterMonth] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMode, setFilterMode] = useState('');
  const [search, setSearch] = useState('');
  const [slipModal, setSlipModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);

  const currentMonth = new Date().toISOString().slice(0, 7);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const m = filterMonth || currentMonth;
    let pdata = null, sdata = null, pendData = null;

    try {
      const res = await feesAPI.adminList({
        month: filterMonth || undefined,
        status: filterStatus || undefined,
        payment_mode: filterMode || undefined,
        search: search || undefined,
      });
      pdata = res.data;
      setPayments(pdata.results?.payments || pdata.payments || []);
    } catch {
      toast.error('Failed to load payments');
      setPayments([]);
    }

    try {
      const res = await feesAPI.summary({ month: m + '-01' });
      sdata = res.data;
      setSummary({
        ...sdata,
        total_collected: pdata?.results?.total_collected ?? pdata?.total_collected ?? sdata.total_collected,
      });
    } catch {
      setSummary(prev => prev);
    }

    try {
      const res = await feesAPI.pending({ month: m + '-01' });
      pendData = res.data;
      setPending(pendData);
    } catch {
      setPending(prev => prev);
    }

    try {
      const res = await invoicesAPI.list();
      setInvoices(Array.isArray(res.data) ? res.data : res.data.results ?? []);
    } catch {
      setInvoices([]);
    }

    setLoading(false);
  }, [filterMonth, filterStatus, filterMode, search, currentMonth]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleViewSlip = async (id) => {
    try {
      const res = await feesAPI.paymentDetail(id);
      setSelectedPayment(res.data);
      setSlipModal(true);
    } catch { toast.error('Failed to load payment'); }
  };

  const handleDownloadSlip = async () => {
    if (!selectedPayment) return;
    try {
      const res = await feesAPI.slip(selectedPayment.id);
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `FeeSlip_${selectedPayment.slip_number}.pdf`;
      a.click();
    } catch { toast.error('Failed to download'); }
  };

  const modeIcon = { cash: '💵', bank_transfer: '🏦' };

  const paymentColumns = [
    {
      key: 'slip_number', label: 'Slip #',
      render: r => <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{r.slip_number}</span>
    },
    {
      key: 'student_name', label: 'Student',
      render: r => <span className="font-semibold text-slate-800 dark:text-slate-200">{r.student_name}</span>
    },
    {
      key: 'student_id_code', label: 'ID',
      render: r => <span className="text-xs text-slate-400">{r.student_id_code}</span>
    },
    {
      key: 'amount', label: 'Amount',
      render: r => <span className="font-semibold text-slate-900 dark:text-white">PKR {parseFloat(r.amount).toLocaleString()}</span>
    },
    {
      key: 'month_display', label: 'Month',
      render: r => <span className="text-sm text-slate-600 dark:text-slate-400">{r.month_display}</span>
    },
    {
      key: 'payment_mode', label: 'Method',
      render: r => (
        <span className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
          {modeIcon[r.payment_mode]} {r.payment_mode_display}
        </span>
      )
    },
    {
      key: 'status', label: 'Status',
      render: r => <span className={`badge badge-${r.status}`}>{r.status_display}</span>
    },
    {
      key: 'paid_at', label: 'Paid',
      render: r => <span className="text-xs text-slate-500">{r.paid_at ? new Date(r.paid_at).toLocaleDateString() : '—'}</span>
    },
    {
      key: 'actions', label: '',
      render: r => (
        <button onClick={() => handleViewSlip(r.id)} title="View Slip"
          className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition-all">
          <FileText size={14} />
        </button>
      )
    },
  ];

  const pendingColumns = [
    {
      key: 'photo', label: '',
      render: r => (
        r.photo
          ? <img src={r.photo} alt="" className="w-8 h-8 rounded-xl object-cover" />
          : <div className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
              {r.full_name?.[0]}
            </div>
      )
    },
    { key: 'student_id', label: 'ID', render: r => <span className="font-mono text-xs text-slate-500">{r.student_id}</span> },
    { key: 'full_name', label: 'Name', render: r => <span className="font-semibold text-slate-800 dark:text-slate-200">{r.full_name}</span> },
    { key: 'phone', label: 'Phone', render: r => <span className="text-sm text-slate-500">{r.phone}</span> },
    {
      key: 'actions', label: '',
      render: r => (
        <button onClick={() => navigate(`/fees/pay?student=${r.id}`)} className="btn-primary text-xs px-3 py-1.5">
          <Banknote size={12} />
          Pay Now
        </button>
      )
    },
  ];

  const markInvoicePaid = async (id) => {
    try {
      await invoicesAPI.markPaid(id);
      setInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, status: 'paid' } : inv));
      toast.success('Invoice marked as paid');
    } catch { toast.error('Failed to mark paid'); }
  };

  const invoiceColumns = [
    {
      key: 'enrollment_number', label: 'Application',
      render: r => <span className="font-mono text-xs text-slate-400">{r.enrollment_number}</span>
    },
    {
      key: 'student_name', label: 'Student',
      render: r => <span className="font-semibold text-slate-800 dark:text-slate-200">{r.student_name}</span>
    },
    {
      key: 'fee_plan', label: 'Plan',
      render: r => <span className="capitalize text-sm text-slate-600 dark:text-slate-400">{r.fee_plan}</span>
    },
    {
      key: 'amount', label: 'Amount',
      render: r => <span className="font-semibold text-slate-900 dark:text-white">PKR {parseFloat(r.amount).toLocaleString()}</span>
    },
    {
      key: 'period_start', label: 'Period',
      render: r => <span className="text-xs text-slate-500">{r.period_start} → {r.period_end}</span>
    },
    {
      key: 'due_date', label: 'Due',
      render: r => <span className="text-xs text-slate-500">{r.due_date}</span>
    },
    {
      key: 'status', label: 'Status',
      render: r => (
        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${
          r.status === 'paid' ? 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
          : r.status === 'overdue' ? 'bg-red-100 dark:bg-red-500/15 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20'
          : 'bg-yellow-100 dark:bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-500/20'
        }`}>
          {r.status}
        </span>
      )
    },
    {
      key: 'actions', label: '',
      render: r => r.status !== 'paid' ? (
        <button onClick={() => markInvoicePaid(r.id)}
          className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
          <CheckCircle size={12} />
          Mark Paid
        </button>
      ) : null
    },
  ];

  const TABS = [
    { id: 'payments', label: 'Payments', icon: FileText },
    { id: 'pending',  label: `Pending (${pending?.pending_count || 0})`, icon: Clock },
    { id: 'invoices', label: `Invoices (${invoices.length})`, icon: Receipt },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <DollarSign size={22} className="text-amber-500" />
            Fee Management
          </h1>
          <p className="page-subtitle">Collect fees, track payments, download slips</p>
        </div>
        <div className="flex gap-2 self-start sm:self-auto">
          <button onClick={() => navigate('/fees/subscriptions')} className="btn-ghost">
            <Calendar size={15} />
            Subscriptions
          </button>
          <button onClick={() => navigate('/fees/pay')} className="btn-primary">
            <Plus size={15} />
            New Payment
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={DollarSign} label="Collected" value={`PKR ${(summary.total_collected || 0).toLocaleString()}`} color="green" />
          <StatCard icon={FileText} label="Payments" value={summary.payment_count || 0} color="blue" />
          <StatCard icon={Clock} label="Pending Students" value={pending?.pending_count || 0} color="yellow" />
          <StatCard emoji="📅" label="Month" value={summary.month || currentMonth} color="purple" />
        </div>
      )}

      {/* By Mode breakdown */}
      {summary?.by_mode?.length > 0 && (
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
            <Banknote size={14} />
            Collection by Method
          </h3>
          <div className="flex flex-wrap gap-3">
            {summary.by_mode.map(m => (
              <div key={m.payment_mode}
                className="flex items-center gap-2 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/8 rounded-xl px-3 py-2">
                <span>{modeIcon[m.payment_mode] || '💰'}</span>
                <span className="text-sm capitalize text-slate-700 dark:text-slate-300">{m.payment_mode.replace('_', ' ')}</span>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">PKR {parseFloat(m.amount || 0).toLocaleString()}</span>
                <span className="text-xs text-slate-400">({m.count})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Table Card */}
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

        {/* Filters (payments tab) */}
        {tab === 'payments' && (
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-white/5">
            <div className="relative">
              <Filter size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input type="month" className="input-field pl-8 max-w-[165px]"
                value={filterMonth} onChange={e => setFilterMonth(e.target.value)} />
            </div>
            <select className="input-field max-w-[130px]" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">All Status</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
            <select className="input-field max-w-[160px]" value={filterMode} onChange={e => setFilterMode(e.target.value)}>
              <option value="">All Methods</option>
              <option value="cash">Cash</option>
              <option value="bank_transfer">Online Transfer</option>
            </select>
            <div className="relative flex-1 min-w-[150px]">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input type="text" placeholder="Search student..." className="input-field pl-8"
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <button onClick={fetchData} className="btn-ghost text-sm">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        )}

        <div className="p-4">
          {tab === 'payments' && (
            <Table columns={paymentColumns} data={payments} loading={loading} emptyMsg="No payments found" />
          )}
          {tab === 'pending' && (
            <Table columns={pendingColumns} data={pending?.students || []} loading={loading} emptyMsg="All fees collected!" />
          )}
          {tab === 'invoices' && (
            <Table columns={invoiceColumns} data={invoices} loading={loading} emptyMsg="No invoices yet — invoices are auto-generated when students are activated" />
          )}
        </div>
      </div>

      {/* Slip Modal */}
      <Modal isOpen={slipModal} onClose={() => setSlipModal(false)} title="Fee Slip" size="xl">
        <FeeSlip
          payment={selectedPayment}
          onDownload={handleDownloadSlip}
          onBack={() => setSlipModal(false)}
        />
      </Modal>
    </div>
  );
}
