import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { enrollmentAPI } from '../services/api';

const STATUS_CONFIG = {
  payment_pending:    { label: 'Payment Pending Approval', color: 'text-yellow-400',  bg: 'bg-yellow-500/10 border-yellow-500/20',  step: 1 },
  under_verification: { label: 'Under Verification',       color: 'text-blue-400',    bg: 'bg-blue-500/10 border-blue-500/20',      step: 2 },
  active:             { label: 'Active — Enrolled',         color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/20',    step: 3 },
  rejected:           { label: 'Rejected',                  color: 'text-red-400',     bg: 'bg-red-500/10 border-red-500/20',        step: 0 },
};

const TIMELINE = [
  { key: 'payment_pending',    label: 'Application & Payment Submitted' },
  { key: 'under_verification', label: 'Payment Under Verification' },
  { key: 'active',             label: 'Enrolled & Active' },
];

const METHOD_LABEL = {
  cash:          'Cash',
  bank_transfer: 'Online Transfer',
};

export default function TrackApplication() {
  const navigate = useNavigate();
  const [appNumber, setAppNumber] = useState('');
  const [result, setResult]       = useState(null);
  const [error, setError]         = useState('');
  const [loading, setLoading]     = useState(false);

  const track = async () => {
    if (!appNumber.trim()) { setError('Please enter your application number'); return; }
    setLoading(true); setError(''); setResult(null);
    try {
      const { data } = await enrollmentAPI.track(appNumber.trim().toUpperCase());
      setResult(data);
    } catch {
      setError('Application not found. Please check your application number.');
    } finally {
      setLoading(false);
    }
  };

  const cfg = result ? (STATUS_CONFIG[result.status] || { label: result.status, color: 'text-white', bg: 'bg-white/5 border-white/10', step: 1 }) : null;
  const currentStep = cfg?.step || 0;

  return (
    <div className="min-h-screen bg-[#07090f] py-12 px-6 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-amber-500/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-yellow-500/6 rounded-full blur-[100px]" />
        <div className="absolute inset-0 opacity-[0.025]"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
      </div>

      <div className="relative max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <button onClick={() => navigate('/home')} className="text-sm text-white/40 hover:text-white/70 mb-6 inline-flex items-center gap-1.5 transition-colors">← Back to Home</button>
          <div className="flex items-center justify-center gap-3 mb-4">
            <img src="/logo.jpg" alt="SFA" className="w-12 h-12 rounded-full border border-white/15" />
          </div>
          <h1 className="text-3xl font-black text-white">Track Your Application</h1>
          <p className="text-white/50 mt-2">Enter your application number to check status</p>
        </div>

        {/* Search */}
        <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/8 mb-6">
          <div className="mb-4">
            <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-1.5">Application Number</label>
            <input value={appNumber} onChange={e => setAppNumber(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && track()}
              placeholder="ENR-2025-0001"
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/20 focus:outline-none focus:border-amber-500/50 transition-all font-mono" />
          </div>
          {error && <p className="text-sm text-red-400 mb-4">{error}</p>}
          <button onClick={track} disabled={loading}
            className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 disabled:opacity-50 transition-all flex items-center justify-center gap-2 text-black">
            {loading && <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />}
            {loading ? 'Searching...' : 'Track Application'}
          </button>
        </div>

        {result && cfg && (
          <div className="space-y-4">
            {/* Status card */}
            <div className={`p-6 rounded-2xl border ${cfg.bg}`}>
              <div className="flex items-center justify-between mb-1">
                <div className="font-mono text-white/50 text-sm">{result.application_number}</div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
              </div>
              <div className="text-xl font-black text-white">{result.full_name}</div>
              <div className="text-white/40 text-sm mt-1">
                Submitted {result.created_at ? new Date(result.created_at).toLocaleDateString('en-PK', { dateStyle: 'medium' }) : '—'}
              </div>
            </div>

            {/* Timeline */}
            {result.status !== 'rejected' && (
              <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/8">
                <div className="text-sm font-semibold text-white/50 uppercase tracking-wider mb-5">Progress</div>
                <div className="space-y-0">
                  {TIMELINE.map((item, i) => {
                    const done   = i + 1 < currentStep;
                    const active = i + 1 === currentStep;
                    return (
                      <div key={item.key} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0
                            ${done ? 'bg-amber-500 text-black' : active ? 'bg-amber-500 text-black ring-4 ring-amber-500/20' : 'bg-white/5 text-white/20'}`}>
                            {done ? '✓' : i + 1}
                          </div>
                          {i < TIMELINE.length - 1 && <div className={`w-0.5 h-8 ${done ? 'bg-amber-500' : 'bg-white/10'}`} />}
                        </div>
                        <div className="pt-1.5 pb-8">
                          <div className={`text-sm font-medium ${active ? 'text-amber-400' : done ? 'text-white/70' : 'text-white/25'}`}>{item.label}</div>
                          {active && <div className="text-xs text-white/40 mt-0.5">Current stage</div>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Rejection */}
            {result.status === 'rejected' && (
              <div className="p-5 rounded-2xl bg-red-500/8 border border-red-500/20">
                <div className="text-red-400 font-semibold mb-1">Application Rejected</div>
                <div className="text-white/60 text-sm">{result.rejection_reason || 'No reason provided. Please contact the academy for more information.'}</div>
                {result.latest_payment?.admin_notes && (
                  <div className="text-white/40 text-xs mt-2">Admin note: {result.latest_payment.admin_notes}</div>
                )}
              </div>
            )}

            {/* Payment status */}
            {result.latest_payment && (
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/8">
                <div className="text-sm font-semibold text-white/50 uppercase tracking-wider mb-3">Payment Status</div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-white">{METHOD_LABEL[result.latest_payment.method] || result.latest_payment.method}</div>
                    <div className="text-xs text-white/40 mt-0.5">
                      {result.latest_payment.submitted_at ? new Date(result.latest_payment.submitted_at).toLocaleString('en-PK') : ''}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                    result.latest_payment.status === 'approved'           ? 'bg-amber-500/15 text-amber-400'  :
                    result.latest_payment.status === 'rejected'           ? 'bg-red-500/15 text-red-400'     :
                    result.latest_payment.status === 'under_verification' ? 'bg-blue-500/15 text-blue-400'   :
                    'bg-yellow-500/15 text-yellow-400'
                  }`}>
                    {result.latest_payment.status?.replace('_', ' ')}
                  </span>
                </div>
                {result.status === 'payment_pending' && (
                  <div className="mt-3 pt-3 border-t border-white/6 text-xs text-yellow-400/70">
                    Cash payment is pending admin confirmation. Please visit the academy if you haven't paid yet.
                  </div>
                )}
                {result.status === 'under_verification' && (
                  <div className="mt-3 pt-3 border-t border-white/6 text-xs text-blue-400/70">
                    Your payment proof is being reviewed. You'll be notified once verified.
                  </div>
                )}
              </div>
            )}

            {/* Active — coach assignment */}
            {result.status === 'active' && (
              <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/20">
                <div className="text-amber-400 font-semibold mb-2">🎉 You are Enrolled!</div>
                {result.assignment ? (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center font-bold text-amber-400 flex-shrink-0">
                      {result.assignment.coach.charAt(0)}
                    </div>
                    <div>
                      <div className="font-semibold text-white">{result.assignment.coach}</div>
                      {result.assignment.slot && <div className="text-xs text-white/40">{result.assignment.slot}</div>}
                      {result.assignment.days?.length > 0 && (
                        <div className="text-xs text-white/40">{result.assignment.days.join(', ')}</div>
                      )}
                    </div>
                    {result.assignment.start && (
                      <div className="ml-auto text-right">
                        <div className="text-xs text-white/40">Starts</div>
                        <div className="text-sm font-medium text-amber-400">{new Date(result.assignment.start).toLocaleDateString()}</div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-white/50 text-sm">Coach assignment is being scheduled by the academy operator. You'll be notified soon.</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
