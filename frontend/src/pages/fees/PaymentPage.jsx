import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { feesAPI, studentsAPI, subscriptionsAPI } from '../../services/api';
import FeeSlip from './FeeSlip';
import toast from 'react-hot-toast';

const STEPS = ['Student & Fee', 'Payment Method', 'Confirm Transfer', 'Receipt'];

const METHOD_CONFIG = {
  cash:          { icon: '💵', label: 'Cash',           desc: 'Record counter payment' },
  bank_transfer: { icon: '🏦', label: 'Online Transfer',  desc: 'Raast / 1Link / IBFT' },
  
};

export default function PaymentPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep]                   = useState(0);
  const [students, setStudents]           = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(searchParams.get('student') || '');
  const [month, setMonth]                 = useState(new Date().toISOString().slice(0, 7));
  const [feeData, setFeeData]             = useState(null);
  const [subData, setSubData]             = useState(null);
  const [loadingFee, setLoadingFee]       = useState(false);
  const [method, setMethod]               = useState('');
  const [paymentResult, setPaymentResult] = useState(null);
  const [processing, setProcessing]       = useState(false);
  const [txRef, setTxRef]                 = useState('');
  const [customAmount, setCustomAmount]   = useState('');

  useEffect(() => {
    studentsAPI.list({ status: 'active', page_size: 200 })
      .then(res => setStudents(res.data.results || res.data));
  }, []);

  const handleCalculateFee = async () => {
    if (!selectedStudent) { toast.error('Select a student'); return; }
    setLoadingFee(true);
    setSubData(null);
    try {
      const [feeRes, subRes] = await Promise.allSettled([
        feesAPI.calculate(selectedStudent, month + '-01'),
        subscriptionsAPI.status({ student_id: selectedStudent }),
      ]);
      if (feeRes.status === 'fulfilled') {
        setFeeData(feeRes.value.data);
        if (feeRes.value.data.fee_amount) setCustomAmount(String(feeRes.value.data.fee_amount));
      } else {
        toast.error('Failed to load fee info');
      }
      if (subRes.status === 'fulfilled') setSubData(subRes.value.data);
    } finally {
      setLoadingFee(false);
    }
  };

  const effectiveAmount = parseFloat(customAmount || feeData?.fee_amount || 0);

  const handleInitiatePayment = async () => {
    if (!effectiveAmount || effectiveAmount <= 0) { toast.error('Enter a valid amount'); return; }
    setProcessing(true);
    try {
      const payload = {
        student_id:   parseInt(selectedStudent),
        payment_mode: method,
        month:        month + '-01',
        custom_amount: effectiveAmount,
      };
      const res = await feesAPI.initiate(payload);
      setPaymentResult(res.data);

      if (method === 'cash' || res.data.status === 'paid') {
        setStep(3);
        toast.success('Payment recorded!');
      } else {
        setStep(2);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to initiate payment');
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmManual = async () => {
    if (!txRef.trim()) { toast.error('Enter transaction reference'); return; }
    setProcessing(true);
    try {
      const res = await feesAPI.confirm(paymentResult.payment_id, { transaction_ref: txRef });
      setPaymentResult(p => ({ ...p, ...res.data, status: 'paid' }));
      setStep(3);
      toast.success('Payment confirmed!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Confirmation failed');
    } finally {
      setProcessing(false);
    }
  };

  const downloadSlip = async () => {
    const id = paymentResult?.payment?.id || paymentResult?.id;
    if (!id) return;
    try {
      const res = await feesAPI.slip(id);
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `FeeSlip_${paymentResult?.slip_number || id}.pdf`;
      a.click();
    } catch { toast.error('Failed to download slip'); }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/fees')} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm flex items-center gap-1 transition-colors">
          ← Back
        </button>
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Record Payment</h2>
          <p className="text-xs text-slate-500">Collect monthly fee with receipt generation</p>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-0">
        {STEPS.map((s, i) => (
          <React.Fragment key={i}>
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all
              ${i === step ? 'bg-primary-500 text-white' : i < step ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-slate-100 text-slate-400 dark:bg-white/5 dark:text-slate-600'}`}>
              <span>{i < step ? '✓' : i + 1}</span>
              <span className="hidden sm:inline">{s}</span>
            </div>
            {i < STEPS.length - 1 && <div className="flex-1 h-px bg-slate-200 dark:bg-white/8 mx-1" />}
          </React.Fragment>
        ))}
      </div>

      {/* ── STEP 0: Student & Fee ── */}
      {step === 0 && (
        <div className="glass-card p-6 space-y-4">
          <h3 className="font-semibold text-slate-800 dark:text-white text-sm">Select Student & Verify Fee</h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Student *</label>
              <select className="input-field" value={selectedStudent}
                onChange={e => { setSelectedStudent(e.target.value); setFeeData(null); setCustomAmount(''); }}>
                <option value="">Choose student...</option>
                {students.map(s => (
                  <option key={s.id} value={s.id}>{s.full_name} — {s.student_id}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Month *</label>
              <input type="month" className="input-field" value={month}
                onChange={e => { setMonth(e.target.value); setFeeData(null); setCustomAmount(''); }} />
            </div>
          </div>

          <button onClick={handleCalculateFee} disabled={!selectedStudent || loadingFee}
            className="btn-secondary text-sm">
            {loadingFee ? 'Loading...' : '🔍 Load Fee Info'}
          </button>

          {feeData && (
            <div className="space-y-3 pt-1">
              {/* Student Card */}
              <div className="flex items-center gap-3 p-3 rounded-xl"
                style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.12)' }}>
                {feeData.photo
                  ? <img src={feeData.photo} alt="" className="w-11 h-11 rounded-full object-cover" />
                  : <div className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-white"
                      style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>{feeData.student?.[0]}</div>}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">{feeData.student}</p>
                  <p className="text-xs text-slate-500">{feeData.student_id}{feeData.program ? ` · ${feeData.program}` : ''}</p>
                </div>
                {feeData.already_paid && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                    ✓ Paid
                  </span>
                )}
              </div>

              {/* Subscription Status Card */}
              {subData && (
                <div className={`p-3 rounded-xl border text-xs ${
                  subData.is_active
                    ? 'bg-emerald-500/8 border-emerald-500/20'
                    : 'bg-amber-500/8 border-amber-500/20'
                }`}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${subData.is_active ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                      <span className={`font-bold ${subData.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                        Subscription {subData.is_active ? 'Active' : 'Pending Payment'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-500">
                      {subData.subscription_end && (
                        <span>Paid until: <strong className="text-slate-700 dark:text-slate-300">
                          {new Date(subData.subscription_end).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </strong></span>
                      )}
                      {subData.days_remaining !== null && (
                        <span className={`font-bold ${subData.days_remaining <= 5 ? 'text-amber-500' : 'text-emerald-500'}`}>
                          {subData.days_remaining}d left
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-slate-400">
                    <span>✓ {subData.months_paid} paid</span>
                    <span>⏳ {subData.months_pending} pending</span>
                  </div>
                </div>
              )}

              {/* Fee Amount */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Monthly Fee (PKR) {feeData.program ? `— ${feeData.program}` : ''}
                </label>
                <input type="number" className="input-field max-w-xs" min="0" step="0.01"
                  placeholder="Enter amount..."
                  value={customAmount}
                  onChange={e => setCustomAmount(e.target.value)} />
                {!feeData.program && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                    ⚠ No active enrollment found — enter the fee amount manually.
                  </p>
                )}
              </div>

              {effectiveAmount > 0 && (
                <div className="flex justify-between items-center pt-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Total: <span className="text-primary-600 dark:text-primary-400">PKR {effectiveAmount.toLocaleString('en', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <button onClick={() => setStep(1)} className="btn-primary text-sm">
                    Continue →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── STEP 1: Payment Method ── */}
      {step === 1 && (
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 dark:text-white text-sm">Select Payment Method</h3>
            <div className="text-xs text-slate-500">Amount: <strong className="text-slate-800 dark:text-white">PKR {effectiveAmount.toLocaleString()}</strong></div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {Object.entries(METHOD_CONFIG).map(([key, cfg]) => (
              <button key={key} onClick={() => setMethod(key)}
                className={`p-4 rounded-xl border-2 text-left transition-all
                  ${method === key
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10'
                    : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'}`}>
                <div className="text-2xl mb-2">{cfg.icon}</div>
                <div className="font-semibold text-slate-800 dark:text-slate-100 text-sm">{cfg.label}</div>
                <p className="text-xs text-slate-400 mt-0.5">{cfg.desc}</p>
              </button>
            ))}
          </div>

          <div className="flex gap-3 pt-1">
            <button onClick={() => setStep(0)} className="btn-secondary text-sm">← Back</button>
            <button onClick={handleInitiatePayment} disabled={!method || processing}
              className="btn-primary flex-1 text-sm">
              {processing ? 'Processing...' : method === 'cash' ? '✓ Record Cash Payment' : `Continue →`}
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 2: Confirm Transfer ── */}
      {step === 2 && paymentResult && (
        <div className="glass-card p-6 space-y-4">
          <h3 className="font-semibold text-slate-800 dark:text-white text-sm">Confirm Transfer</h3>

          <div className="p-4 rounded-xl" style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.12)' }}>
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs text-slate-500">Transaction Reference</p>
                <p className="text-base font-bold text-slate-800 dark:text-white font-mono">{paymentResult.transaction_ref}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Amount</p>
                <p className="text-base font-bold text-primary-600 dark:text-primary-400">PKR {parseFloat(paymentResult.amount).toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Transaction Reference Number *</label>
            <input className="input-field" placeholder="e.g. EP1234567890 or bank reference..."
              value={txRef} onChange={e => setTxRef(e.target.value)} />
            <p className="text-xs text-slate-400">Enter the reference from your {METHOD_CONFIG[method]?.label || ''} confirmation SMS</p>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="btn-secondary text-sm">← Back</button>
            <button onClick={handleConfirmManual} disabled={!txRef.trim() || processing} className="btn-success flex-1 text-sm">
              {processing ? 'Confirming...' : '✓ Confirm Payment'}
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 3: Receipt ── */}
      {step === 3 && (
        <>
          {/* Subscription active confirmation */}
          <div className="glass-card p-4 flex items-center gap-3 border border-emerald-500/20 bg-emerald-500/5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center text-lg">✅</div>
            <div>
              <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">Subscription Updated</div>
              <div className="text-xs text-slate-500 mt-0.5">
                {feeData?.student}'s subscription for {new Date().toLocaleDateString('en', { month: 'long', year: 'numeric' })} is now <strong>active</strong>.
              </div>
            </div>
            <button onClick={() => navigate('/fees/subscriptions')} className="ml-auto text-xs text-primary-500 hover:underline font-semibold whitespace-nowrap">
              View All →
            </button>
          </div>
          <FeeSlip
            payment={paymentResult?.payment || paymentResult}
            student={feeData}
            onDownload={downloadSlip}
            onNewPayment={() => {
              setStep(0); setFeeData(null); setSubData(null); setPaymentResult(null);
              setSelectedStudent(''); setMethod(''); setTxRef(''); setCustomAmount('');
            }}
            onBack={() => navigate('/fees')}
          />
        </>
      )}
    </div>
  );
}
