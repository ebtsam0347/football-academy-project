import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { enrollmentAPI, programsAPI } from '../services/api';

const STEPS = ['Student', 'Guardian', 'Medical', 'Program', 'Payment'];

const METHOD_OPTS = [
  { id: 'cash',          label: 'Cash',          icon: '💵', desc: 'Pay at academy' },
  { id: 'bank_transfer', label: 'Online Transfer', icon: '🏦', desc: 'Online transfer' },
];

function parseAgeGroup(ageGroup) {
  if (!ageGroup) return null;
  const rangeMatch = String(ageGroup).match(/(\d+)\s*[-–—to]+\s*(\d+)/i);
  if (rangeMatch) return { min: parseInt(rangeMatch[1]), max: parseInt(rangeMatch[2]) };
  const plusMatch = String(ageGroup).match(/(\d+)\s*\+/);
  if (plusMatch) return { min: parseInt(plusMatch[1]), max: 150 };
  return null;
}
function calcAge(dob) {
  if (!dob) return null;
  const today = new Date();
  const birth = new Date(dob);
  if (isNaN(birth.getTime())) return null;
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

/* ── Shared input styles ── */
const inp = 'w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/20 focus:outline-none focus:border-amber-500/50 focus:bg-white/8 transition-all';
const sel = 'w-full px-4 py-2.5 rounded-xl bg-[#1a1f2e] border border-white/10 text-white focus:outline-none focus:border-amber-500/50 transition-all';
const tex = `${inp} resize-none`;
const lbl = 'block text-xs font-semibold text-white/50 tracking-wider mb-1.5';

function Field({ label, error, children }) {
  return (
    <div>
      <label className={lbl}>{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}

function StepIndicator({ current }) {
  return (
    <div className="flex items-center justify-center mb-10">
      {STEPS.map((label, i) => (
        <div key={label} className="flex items-center">
          <div className="flex flex-col items-center">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all
              ${i < current ? 'bg-amber-500 text-black' : i === current ? 'bg-amber-500 text-black ring-4 ring-amber-500/20' : 'bg-white/8 text-white/30'}`}>
              {i < current ? '✓' : i + 1}
            </div>
            <div className={`mt-1.5 text-[10px] font-semibold hidden sm:block ${i === current ? 'text-amber-400' : 'text-white/25'}`}>{label}</div>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`w-10 sm:w-16 h-0.5 mx-1.5 transition-all ${i < current ? 'bg-amber-500' : 'bg-white/10'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function ProgramCard({ program, selected, onSelect, dob }) {
  const isFull    = program.available_seats <= 0;
  const isLimited = !isFull && program.available_seats <= Math.ceil(program.total_seats * 0.2);
  const isSelected = selected?.id === program.id;

  const age       = calcAge(dob);
  const ageRange  = parseAgeGroup(program.age_group);
  const ageKnown  = age !== null && ageRange !== null;
  const isEligible = !ageKnown || (age >= ageRange.min && age <= ageRange.max);
  const isDisabled = isFull || !isEligible;

  return (
    <button type="button" disabled={isDisabled} onClick={() => !isDisabled && onSelect(program)}
      className={`w-full text-left p-5 rounded-2xl border-2 transition-all ${
        isDisabled && !isEligible ? 'opacity-50 cursor-not-allowed border-red-500/20 bg-red-500/3' :
        isFull     ? 'opacity-40 cursor-not-allowed border-white/8 bg-white/3' :
        isSelected ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30' :
                     'border-white/10 bg-white/3 hover:border-white/25 hover:bg-white/5'
      }`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="font-black text-white text-base leading-tight">{program.title}</div>
          <div className="text-white/50 text-xs mt-0.5">Ages {program.age_group}</div>
          {ageKnown && (
            <div className={`mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
              isEligible
                ? 'bg-green-500/15 border border-green-500/30 text-green-400'
                : 'bg-red-500/15 border border-red-500/30 text-red-400'
            }`}>
              {isEligible ? '✓ Eligible' : '✗ Not Eligible'} (age {age})
            </div>
          )}
        </div>
        <div className="text-right shrink-0">
          <div className="font-black text-amber-400 text-lg">Rs. {Number(program.monthly_fee).toLocaleString()}</div>
          <div className="text-white/30 text-xs">per month</div>
          {program.admission_fee_enabled && Number(program.effective_admission) > 0 && (
            <div className="text-orange-400/80 text-[10px] mt-0.5">
              + Rs. {Number(program.effective_admission).toLocaleString()} admission
            </div>
          )}
          {program.admission_fee_enabled && program.admission_fee_waived && (
            <div className="text-amber-400/70 text-[10px] mt-0.5">admission waived ✓</div>
          )}
        </div>
      </div>

      <p className="text-white/50 text-xs mb-3 line-clamp-2">{program.description}</p>

      <div className="flex flex-wrap gap-2 text-xs mb-3">
        {program.training_days?.length > 0 && (
          <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/8 text-white/50">
            📅 {program.training_days.map(d => d.slice(0, 3)).join(', ')}
          </span>
        )}
        {program.timing && (
          <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/8 text-white/50">
            🕐 {program.timing}
          </span>
        )}
        <span className={`px-2 py-0.5 rounded-md border text-xs font-semibold ${
          isFull ? 'bg-red-500/10 border-red-500/20 text-red-400' :
          isLimited ? 'bg-orange-500/10 border-orange-500/20 text-orange-400' :
          'bg-amber-500/10 border-amber-500/20 text-amber-400'
        }`}>
          🪑 {isFull ? 'Full' : `${program.available_seats} seats left${isLimited ? ' ⚡' : ''}`}
        </span>
      </div>

      {program.coaches_detail?.length > 0 && (
        <div className="flex items-center gap-1.5">
          {program.coaches_detail.slice(0, 3).map(c => (
            c.photo
              ? <img key={c.id} src={c.photo?.startsWith('http') ? c.photo : `${process.env.REACT_APP_MEDIA_URL || 'http://localhost:8000'}${c.photo}`} alt={c.full_name}
                  className="w-5 h-5 rounded-full object-cover ring-1 ring-amber-500/30" />
              : <div key={c.id} className="w-5 h-5 rounded-full bg-amber-500/20 flex items-center justify-center text-[9px] font-bold text-amber-400">
                  {c.full_name.charAt(0)}
                </div>
          ))}
          <span className="text-xs text-white/30">{program.coaches_detail.map(c => c.full_name).join(', ')}</span>
        </div>
      )}

      {isSelected && (
        <div className="mt-3 pt-3 border-t border-amber-500/20 flex items-center gap-2 text-amber-400 text-xs font-semibold">
          <span>✓</span> Selected
        </div>
      )}
    </button>
  );
}

function PaymentDetailRow({ label, value, mono }) {
  if (!value) return null;
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/6 last:border-0">
      <span className="text-sm text-white/50">{label}</span>
      <span className={`text-sm font-semibold text-white ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}

export default function EnrollmentForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedProgramId = searchParams.get('program') ? parseInt(searchParams.get('program')) : null;

  const [step, setStep]           = useState(0);
  const [loading, setLoading]     = useState(false);
  const [errors, setErrors]       = useState({});
  const [submitted, setSubmitted] = useState(null);

  // File previews
  const [photoPreview, setPhotoPreview] = useState(null);
  const [sigPreview, setSigPreview]     = useState(null);

  // Programs
  const [programs, setPrograms]             = useState([]);
  const [programsLoading, setProgramsLoading] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [selectedSlot, setSelectedSlot]       = useState(null);

  // Academy payment info
  const [payInfo, setPayInfo]               = useState(null);
  const [payInfoLoading, setPayInfoLoading] = useState(false);

  const [form, setForm] = useState({
    // Step 1 — Student
    full_name: '', father_name: '', date_of_birth: '', gender: '',
    cnic: '', phone: '', email: '', address: '', city: '', photo: null,
    // Step 2 — Guardian
    parent_name: '', parent_phone: '', parent_whatsapp: '',
    parent_address: '', parent_cnic: '', parent_signature: null,
    guardian_consent: false,
    // Step 3 — Medical
    blood_group: 'unknown', allergies: '', medical_conditions: '',
    injury_history: '', emergency_medical_notes: '',
    // Step 4 — Program (selectedProgram state)
    // Step 5 — Payment
    payment_method: '',
    payment_proof: null,
    transaction_id: '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // Fetch programs when reaching step 4
  const [programsError, setProgramsError] = useState(false);
  useEffect(() => {
    if (step === 3 && programs.length === 0 && !programsError) {
      setProgramsLoading(true);
      programsAPI.public()
        .then(r => {
          const list = Array.isArray(r.data) ? r.data : r.data.results ?? [];
          setPrograms(list);
          // Pre-select from URL param
          if (preselectedProgramId) {
            const match = list.find(p => p.id === preselectedProgramId);
            if (match && match.available_seats > 0) setSelectedProgram(match);
          }
        })
        .catch(() => { setProgramsError(true); })
        .finally(() => setProgramsLoading(false));
    }
  }, [step, programs.length, preselectedProgramId, programsError]);

  // Reset slot when program changes
  useEffect(() => {
    setSelectedSlot(null);
  }, [selectedProgram]);

  // Fetch payment info when reaching step 5 for online methods
  const isOnline = form.payment_method === 'bank_transfer';
  useEffect(() => {
    if (step === 4 && isOnline && !payInfo) {
      setPayInfoLoading(true);
      enrollmentAPI.paymentInfo()
        .then(r => setPayInfo(r.data))
        .catch(() => {})
        .finally(() => setPayInfoLoading(false));
    }
  }, [step, isOnline, payInfo]);

  const validate = () => {
    const e = {};
    if (step === 0) {
      if (!form.full_name.trim())   e.full_name    = 'Required';
      if (!form.father_name.trim()) e.father_name  = 'Required';
      if (!form.date_of_birth)      e.date_of_birth = 'Required';
      if (!form.gender)             e.gender        = 'Required';
      if (!form.cnic.trim())        e.cnic          = 'Required';
      if (!form.phone.trim())       e.phone         = 'Required';
      if (!form.address.trim())     e.address       = 'Required';
      if (!form.city.trim())        e.city          = 'Required';
    }
    if (step === 1) {
      if (!form.parent_name.trim())  e.parent_name  = 'Required';
      if (!form.parent_phone.trim()) e.parent_phone = 'Required';
      if (!form.guardian_consent)    e.guardian_consent = 'You must consent to proceed';
    }
    if (step === 3) {
      if (!selectedProgram) {
        e.program = 'Please select a training program';
      } else if (selectedProgram.available_seats <= 0) {
        e.program = 'This program is full. Please choose another.';
      } else {
        const age      = calcAge(form.date_of_birth);
        const ageRange = parseAgeGroup(selectedProgram.age_group);
        if (age !== null && ageRange !== null && (age < ageRange.min || age > ageRange.max)) {
          e.program = `Student is ${age} years old and does not meet the age requirement (${selectedProgram.age_group}) for this program.`;
        }
      }
    }
    if (step === 4) {
      if (!form.payment_method)                     e.payment_method = 'Please select a payment method';
      if (isOnline && !form.payment_proof)          e.payment_proof  = 'Please upload your payment proof';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => { if (validate()) setStep(s => s + 1); };
  const back = () => { setStep(s => s - 1); setErrors({}); };

  const handlePhoto = e => {
    const f = e.target.files[0]; if (!f) return;
    set('photo', f); setPhotoPreview(URL.createObjectURL(f));
  };
  const handleSig = e => {
    const f = e.target.files[0]; if (!f) return;
    set('parent_signature', f); setSigPreview(URL.createObjectURL(f));
  };

  const submit = async () => {
    if (!validate()) return;
    setLoading(true);

    const fd = new FormData();
    const fileKeys = ['photo', 'parent_signature', 'payment_proof'];
    Object.entries(form).forEach(([k, v]) => {
      if (fileKeys.includes(k)) return;
      if (v !== null && v !== undefined && v !== '')
        fd.append(k, v === true ? 'true' : v === false ? 'false' : v);
    });
    if (form.photo)            fd.append('photo', form.photo);
    if (form.parent_signature) fd.append('parent_signature', form.parent_signature);
    if (form.payment_proof)    fd.append('payment_proof', form.payment_proof);
    fd.append('program', selectedProgram.id);
    if (selectedSlot) fd.append('slot', selectedSlot.id);

    try {
      const { data } = await enrollmentAPI.apply(fd);
      setSubmitted(data);
    } catch (err) {
      const detail = err.response?.data;
      if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
        // If program validation failed, go back to program step
        if (detail.program) {
          setStep(3);
          setErrors(detail);
        } else {
          setErrors(detail);
        }
      } else {
        setErrors({ _general: 'Submission failed. Please try again.' });
      }
    } finally {
      setLoading(false);
    }
  };

  /* ── Success screen ── */
  if (submitted) {
    const isOnline      = submitted.payment_method === 'bank_transfer';
    const fb            = submitted.fee_breakdown || {};
    const monthlyFee    = Number(fb.monthly_fee ?? submitted.fee ?? 0);
    const admissionFee  = Number(fb.admission_fee ?? 0);
    const total         = Number(fb.total ?? submitted.fee ?? 0);
    const admEnabled    = selectedProgram?.admission_fee_enabled;
    const admWaived     = selectedProgram?.admission_fee_waived;
    const admOriginal   = Number(selectedProgram?.admission_fee_amount ?? 0);

    const METHOD_LABELS = {
      cash: 'Cash (Pay at Academy)',
      bank_transfer: 'Bank Transfer',
      bank_transfer: 'Online Transfer',
    };

    return (
      <div className="min-h-screen bg-[#07090f] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">

          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 rounded-full bg-amber-500/15 border-2 border-amber-500/30 flex items-center justify-center mx-auto mb-5 text-4xl">
              🎉
            </div>
            <h1 className="text-3xl font-black text-white mb-2">Application Submitted!</h1>
            <p className="text-white/40 text-sm">Your enrollment has been received successfully</p>
          </div>

          {/* Application Number */}
          <div className="p-5 rounded-2xl bg-white/3 border border-amber-500/25 mb-4 text-center">
            <div className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-1">Application Number</div>
            <div className="text-3xl font-black text-amber-400 tracking-wide mb-1">
              {submitted.application_number}
            </div>
            <div className="text-xs text-white/25">Save this number to track your enrollment status</div>
          </div>

          {/* Program info */}
          {submitted.program && (
            <div className="px-5 py-3 rounded-xl bg-white/4 border border-white/8 mb-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 flex items-center justify-center flex-shrink-0 text-lg">⚽</div>
              <div>
                <div className="text-xs text-white/40 uppercase tracking-wider">Enrolled in</div>
                <div className="font-bold text-white text-sm mt-0.5">{submitted.program}</div>
                {selectedSlot && (
                  <div className="text-xs text-white/35 mt-0.5">Slot: {selectedSlot.name}</div>
                )}
              </div>
            </div>
          )}

          {/* Fee Breakdown */}
          <div className="rounded-2xl bg-white/3 border border-white/8 mb-4 overflow-hidden">
            <div className="px-5 py-3 border-b border-white/6 flex items-center gap-2">
              <span className="text-sm">💰</span>
              <span className="text-xs font-bold text-white/60 uppercase tracking-widest">Fee Details</span>
            </div>
            <div className="px-5 py-4 space-y-3">
              {/* Monthly Fee */}
              <div className="flex items-center justify-between">
                <span className="text-sm text-white/55">Monthly Fee</span>
                <span className="text-sm font-bold text-white">
                  Rs. {monthlyFee.toLocaleString()}
                </span>
              </div>

              {/* Admission Fee row — only if program has admission fee enabled */}
              {admEnabled && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/55">Admission Fee</span>
                  {admWaived ? (
                    <div className="flex items-center gap-2">
                      {admOriginal > 0 && (
                        <span className="text-xs text-white/25 line-through">Rs. {admOriginal.toLocaleString()}</span>
                      )}
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/25 text-xs font-bold text-amber-400">
                        Waived ✓
                      </span>
                    </div>
                  ) : (
                    <span className="text-sm font-bold text-white">
                      Rs. {admissionFee.toLocaleString()}
                    </span>
                  )}
                </div>
              )}

              {/* Divider + Total */}
              <div className="pt-2 border-t border-white/8 flex items-center justify-between">
                <span className="text-sm font-bold text-white">Total Amount</span>
                <span className="text-xl font-black text-amber-400">
                  Rs. {total.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Status */}
          <div className={`rounded-xl border mb-4 overflow-hidden ${
            isOnline ? 'bg-blue-500/6 border-blue-500/20' : 'bg-yellow-500/6 border-yellow-500/20'
          }`}>
            <div className={`px-5 py-3 border-b ${isOnline ? 'border-blue-500/15' : 'border-yellow-500/15'}`}>
              <div className="text-xs font-bold uppercase tracking-widest text-white/40 mb-1">Payment Status</div>
              <div className={`flex items-center gap-2 font-bold text-sm ${isOnline ? 'text-blue-400' : 'text-yellow-400'}`}>
                <span>{isOnline ? '📤' : '⏳'}</span>
                {isOnline ? 'Under Verification' : 'Payment Pending'}
              </div>
            </div>
            <div className="px-5 py-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/35">Payment Method</span>
                <span className="text-white/70 font-medium">
                  {METHOD_LABELS[submitted.payment_method] || submitted.payment_method}
                </span>
              </div>
              <p className={`text-xs mt-1 ${isOnline ? 'text-blue-300/60' : 'text-yellow-300/60'}`}>
                {isOnline
                  ? 'Your payment proof has been submitted. Admin will verify within 24 hours.'
                  : `Please visit the academy with Rs. ${total.toLocaleString()} to complete your enrollment.`}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <button onClick={() => navigate('/track')}
              className="w-full py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-black transition-all">
              Track My Application
            </button>
            <button onClick={() => navigate('/home')}
              className="w-full py-3 rounded-xl font-semibold text-sm border border-white/10 text-white/50 hover:text-white hover:border-white/20 transition-all">
              Back to Home
            </button>
          </div>

        </div>
      </div>
    );
  }

  /* ── Main form ── */
  return (
    <div className="min-h-screen bg-[#07090f] py-12 px-6">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <button onClick={() => navigate('/home')} className="text-sm text-white/40 hover:text-white/70 mb-6 inline-block">← Back to Home</button>
          <h1 className="text-3xl font-black text-white">Student Enrollment</h1>
          <p className="text-white/50 mt-2">Complete all steps to submit your application</p>
        </div>

        <StepIndicator current={step} />

        {errors._general && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {errors._general}
          </div>
        )}

        <div className={`rounded-2xl bg-white/[0.03] border border-white/8 ${step === 3 ? 'p-5' : 'p-8'}`}>

          {/* ── STEP 1: Student ── */}
          {step === 0 && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-white mb-6">Student Information</h2>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Full Name *" error={errors.full_name}>
                  <input className={inp} value={form.full_name} onChange={e => set('full_name', e.target.value)} placeholder="Muhammad Ali" />
                </Field>
                <Field label="Father's Name *" error={errors.father_name}>
                  <input className={inp} value={form.father_name} onChange={e => set('father_name', e.target.value)} placeholder="Ahmad Ali" />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Date of Birth *" error={errors.date_of_birth}>
                  <input type="date" className={inp} value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)} />
                  {calcAge(form.date_of_birth) !== null && (
                    <p className="mt-1 text-xs text-amber-400/80">Age: {calcAge(form.date_of_birth)} years</p>
                  )}
                </Field>
                <Field label="Gender *" error={errors.gender}>
                  <select className={sel} value={form.gender} onChange={e => set('gender', e.target.value)}>
                    <option value="">Select Gender</option>
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="CNIC / B-Form *" error={errors.cnic}>
                  <input className={inp} value={form.cnic} onChange={e => set('cnic', e.target.value)} placeholder="36302-XXXXXXX-X" />
                </Field>
                <Field label="Phone *" error={errors.phone}>
                  <input type="tel" className={inp} value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+92 300 0000000" />
                </Field>
              </div>
              <Field label="Email" error={errors.email}>
                <input type="email" className={inp} value={form.email} onChange={e => set('email', e.target.value)} placeholder="email@example.com" />
              </Field>
              <Field label="Address *" error={errors.address}>
                <textarea rows={2} className={tex} value={form.address} onChange={e => set('address', e.target.value)} placeholder="House #, Street, Area" />
              </Field>
              <Field label="City *" error={errors.city}>
                <input className={inp} value={form.city} onChange={e => set('city', e.target.value)} placeholder="Lahore" />
              </Field>
              <Field label="Student Photo">
                <label className="flex items-center gap-4 cursor-pointer">
                  {photoPreview
                    ? <img src={photoPreview} alt="preview" className="w-16 h-16 rounded-xl object-cover ring-2 ring-amber-500/30" />
                    : <div className="w-16 h-16 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/30 text-2xl">📷</div>
                  }
                  <div>
                    <div className="text-sm text-white/70 font-medium">Upload Photo</div>
                    <div className="text-xs text-white/30">JPG, PNG up to 5MB</div>
                  </div>
                  <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
                </label>
              </Field>
            </div>
          )}

          {/* ── STEP 2: Guardian ── */}
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-white mb-6">Parent / Guardian Information</h2>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Parent/Guardian Name *" error={errors.parent_name}>
                  <input className={inp} value={form.parent_name} onChange={e => set('parent_name', e.target.value)} placeholder="Full name" />
                </Field>
                <Field label="Parent Phone *" error={errors.parent_phone}>
                  <input type="tel" className={inp} value={form.parent_phone} onChange={e => set('parent_phone', e.target.value)} placeholder="+92 300 0000000" />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="WhatsApp Number">
                  <input type="tel" className={inp} value={form.parent_whatsapp} onChange={e => set('parent_whatsapp', e.target.value)} placeholder="If different" />
                </Field>
                <Field label="Parent CNIC">
                  <input className={inp} value={form.parent_cnic} onChange={e => set('parent_cnic', e.target.value)} placeholder="36302-XXXXXXX-X" />
                </Field>
              </div>
              <Field label="Parent Address">
                <textarea rows={2} className={tex} value={form.parent_address} onChange={e => set('parent_address', e.target.value)} placeholder="If different from student's address" />
              </Field>
              <Field label="Parent Signature (optional)">
                <label className="flex items-center gap-4 cursor-pointer">
                  {sigPreview
                    ? <img src={sigPreview} alt="sig" className="h-12 rounded-lg ring-1 ring-white/10 object-contain" />
                    : <div className="w-16 h-12 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/30">✍️</div>
                  }
                  <div>
                    <div className="text-sm text-white/70 font-medium">Upload Signature</div>
                    <div className="text-xs text-white/30">Photo of handwritten signature</div>
                  </div>
                  <input type="file" accept="image/*" onChange={handleSig} className="hidden" />
                </label>
              </Field>
              <div className={`p-4 rounded-xl border ${errors.guardian_consent ? 'border-red-500/40 bg-red-500/5' : 'border-white/10 bg-white/3'}`}>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" checked={form.guardian_consent} onChange={e => set('guardian_consent', e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-amber-500 flex-shrink-0" />
                  <span className="text-sm text-white/70">
                    I, as parent/guardian, consent to my child's enrollment in the Football Academy and agree to all training activities, policies, and the use of photos/videos for academy purposes.
                  </span>
                </label>
                {errors.guardian_consent && <p className="mt-2 text-xs text-red-400 ml-7">{errors.guardian_consent}</p>}
              </div>
            </div>
          )}

          {/* ── STEP 3: Medical ── */}
          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-xl font-bold text-white mb-6">Medical Information</h2>
              <Field label="Blood Group">
                <select className={sel} value={form.blood_group} onChange={e => set('blood_group', e.target.value)}>
                  {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(g => <option key={g} value={g}>{g}</option>)}
                  <option value="unknown">Unknown</option>
                </select>
              </Field>
              <Field label="Allergies (if any)">
                <textarea rows={2} className={tex} value={form.allergies} onChange={e => set('allergies', e.target.value)} placeholder="List any known allergies..." />
              </Field>
              <Field label="Medical Conditions">
                <textarea rows={2} className={tex} value={form.medical_conditions} onChange={e => set('medical_conditions', e.target.value)} placeholder="Any chronic conditions, medications..." />
              </Field>
              <Field label="Injury History">
                <textarea rows={2} className={tex} value={form.injury_history} onChange={e => set('injury_history', e.target.value)} placeholder="Previous injuries or surgeries..." />
              </Field>
              <Field label="Emergency Medical Notes">
                <textarea rows={2} className={tex} value={form.emergency_medical_notes} onChange={e => set('emergency_medical_notes', e.target.value)} placeholder="Important info for emergency staff..." />
              </Field>
              <div className="p-4 rounded-xl bg-blue-500/8 border border-blue-500/20 text-sm text-blue-300">
                All medical information is kept strictly confidential for the student's safety.
              </div>
            </div>
          )}

          {/* ── STEP 4: Program Selection ── */}
          {step === 3 && (
            <div>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-white mb-1">Select a Training Program</h2>
                <p className="text-white/40 text-sm">Choose the program that fits your age group and goals</p>
              </div>

              {errors.program && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                  {Array.isArray(errors.program) ? errors.program[0] : errors.program}
                </div>
              )}

              {programsLoading ? (
                <div className="flex items-center justify-center py-16 text-white/30">
                  <span className="w-6 h-6 border-2 border-white/20 border-t-white/50 rounded-full animate-spin mr-3" />
                  Loading programs...
                </div>
              ) : programsError ? (
                <div className="text-center py-12 text-white/40">
                  <div className="text-3xl mb-3">⚠️</div>
                  <div className="text-white/60">Could not load programs.</div>
                  <div className="text-xs mt-1">Please check your connection and try again.</div>
                  <button onClick={() => { setProgramsError(false); setPrograms([]); }}
                    className="mt-4 px-5 py-2 rounded-lg border border-white/20 text-sm text-white/60 hover:text-white hover:border-white/40 transition-all">
                    Retry
                  </button>
                </div>
              ) : programs.length === 0 ? (
                <div className="text-center py-12 text-white/40">
                  <div className="text-3xl mb-3">📋</div>
                  <div>No programs available at this time.</div>
                  <div className="text-xs mt-1">Please contact the academy for more information.</div>
                </div>
              ) : (
                <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                  {programs.map(p => (
                    <ProgramCard key={p.id} program={p} selected={selectedProgram} onSelect={setSelectedProgram} dob={form.date_of_birth} />
                  ))}
                </div>
              )}

              {/* Slot selection + fee breakdown */}
              {selectedProgram && (
                <div className="mt-4 space-y-3">
                  {/* Slot selector */}
                  {selectedProgram.slots?.length > 0 && (
                    <div>
                      <div className="text-xs text-white/40 uppercase tracking-wider font-semibold mb-2">Choose Time Slot</div>
                      <div className="space-y-1.5">
                        {selectedProgram.slots.map(s => (
                          <button key={s.id} type="button"
                            onClick={() => setSelectedSlot(selectedSlot?.id === s.id ? null : s)}
                            className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all text-left ${
                              selectedSlot?.id === s.id
                                ? 'border-amber-500/40 bg-amber-500/8 text-amber-400'
                                : 'border-white/8 bg-white/3 text-white/60 hover:border-white/15'
                            }`}>
                            <div>
                              <span className="font-semibold text-sm">{s.name}</span>
                              {s.coach_name && <span className="ml-2 text-xs opacity-60">· {s.coach_name}</span>}
                            </div>
                            <span className="text-xs opacity-60">
                              {s.start_time?.slice(0,5)} – {s.end_time?.slice(0,5)}
                              {s.days?.length > 0 && <> · {s.days.map(d => d.slice(0,3)).join(', ')}</>}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Fee breakdown */}
                  <div className="p-4 rounded-xl bg-amber-500/8 border border-amber-500/20">
                    <div className="text-xs text-amber-400/70 font-semibold uppercase tracking-wider mb-3">Fee Breakdown</div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="text-white/60">Monthly fee</span>
                        <span className="text-white font-semibold">Rs. {Number(selectedProgram.monthly_fee).toLocaleString()}</span>
                      </div>
                      {selectedProgram.admission_fee_enabled && Number(selectedProgram.effective_admission) > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-white/60">Admission fee</span>
                          <span className="text-white font-semibold">Rs. {Number(selectedProgram.effective_admission).toLocaleString()}</span>
                        </div>
                      )}
                      {selectedProgram.admission_fee_enabled && selectedProgram.admission_fee_waived && (
                        <div className="flex justify-between text-sm">
                          <span className="text-amber-400">Admission fee</span>
                          <span className="text-amber-400 font-semibold">Waived ✓</span>
                        </div>
                      )}
                      <div className="flex justify-between pt-2 border-t border-amber-500/20">
                        <span className="text-white font-bold">Total Payable</span>
                        <span className="font-black text-amber-400 text-lg">
                          Rs. {(Number(selectedProgram.monthly_fee) + Number(selectedProgram.effective_admission || 0)).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── STEP 5: Payment ── */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Payment</h2>
                <p className="text-white/40 text-sm">Choose how you'll pay the enrollment fee</p>
              </div>

              {/* Program fee summary (locked) */}
              {selectedProgram && (
                <div className="p-4 rounded-xl bg-white/3 border border-white/8">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="text-xs text-white/40 uppercase tracking-wider">Program</div>
                      <div className="font-bold text-white mt-0.5">{selectedProgram.title}</div>
                      {selectedSlot && <div className="text-xs text-white/40 mt-0.5">Slot: {selectedSlot.name}</div>}
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-white/40 uppercase tracking-wider">Monthly Fee</div>
                      <div className="font-black text-amber-400 text-xl mt-0.5">
                        Rs. {(Number(selectedProgram.monthly_fee) + Number(selectedProgram.effective_admission || 0)).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Payment method */}
              <div>
                <label className={lbl}>Payment Method *</label>
                <div className="grid grid-cols-2 gap-3">
                  {METHOD_OPTS.map(m => (
                    <button key={m.id} type="button" onClick={() => set('payment_method', m.id)}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left ${
                        form.payment_method === m.id
                          ? 'border-green-500 bg-amber-500/10'
                          : 'border-white/10 bg-white/3 hover:border-white/20'
                      }`}>
                      <span className="text-2xl">{m.icon}</span>
                      <div>
                        <div className="font-semibold text-white text-sm">{m.label}</div>
                        <div className="text-xs text-white/40">{m.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
                {errors.payment_method && <p className="mt-1.5 text-xs text-red-400">{errors.payment_method}</p>}
              </div>

              {/* Cash message */}
              {form.payment_method === 'cash' && (
                <div className="p-4 rounded-xl bg-yellow-500/8 border border-yellow-500/20">
                  <div className="font-semibold text-yellow-400 text-sm mb-1">⏳ Cash Payment</div>
                  <p className="text-yellow-300/70 text-sm">
                    Your application will be submitted with status <strong>Payment Pending</strong>.
                    Visit the academy with <strong>Rs. {(Number(selectedProgram?.monthly_fee || 0) + Number(selectedProgram?.effective_admission || 0)).toLocaleString()}</strong> and admin will confirm your enrollment.
                  </p>
                </div>
              )}

              {/* Online payment details + proof */}
              {isOnline && (
                <div className="space-y-4">
                  <div className="p-5 rounded-2xl bg-white/3 border border-white/8">
                    <div className="font-semibold text-white mb-3 flex items-center gap-2">
                      <span>🏦</span> Transfer payment to
                    </div>
                    {payInfoLoading ? (
                      <div className="flex items-center gap-2 text-white/40 text-sm py-2">
                        <span className="w-4 h-4 border-2 border-white/20 border-t-white/50 rounded-full animate-spin" />
                        Loading payment details...
                      </div>
                    ) : payInfo ? (
                      <div>
                        <PaymentDetailRow label="Bank"           value={payInfo.bank_name} />
                        <PaymentDetailRow label="Account Title"  value={payInfo.account_title} />
                        <PaymentDetailRow label="Account Number" value={payInfo.account_number} mono />
                        <PaymentDetailRow label="IBAN"           value={payInfo.iban} mono />
                        {payInfo.qr_code && (
                          <div className="mt-3 text-center">
                            <img src={payInfo.qr_code} alt="QR" className="w-28 h-28 mx-auto rounded-xl bg-white p-1 object-contain" />
                            <p className="text-xs text-white/30 mt-1">Scan to pay</p>
                          </div>
                        )}
                        {payInfo.notes && <p className="mt-3 text-xs text-white/40 pt-2 border-t border-white/6">{payInfo.notes}</p>}
                      </div>
                    ) : (
                      <p className="text-white/30 text-sm">Payment details not configured. Contact the academy.</p>
                    )}
                  </div>

                  <Field label="Upload Payment Proof *" error={errors.payment_proof}>
                    <label className={`flex items-center gap-3 cursor-pointer p-4 rounded-xl border transition-all ${
                      errors.payment_proof ? 'border-red-500/40 bg-red-500/5' :
                      form.payment_proof   ? 'border-amber-500/40 bg-amber-500/5' :
                      'border-white/10 bg-white/3 hover:border-white/20'
                    }`}>
                      <span className="text-2xl">{form.payment_proof ? '✅' : '📎'}</span>
                      <div>
                        <div className="text-sm font-medium text-white/80">
                          {form.payment_proof ? form.payment_proof.name : 'Upload screenshot or receipt'}
                        </div>
                        <div className="text-xs text-white/30">JPG, PNG, PDF up to 5MB</div>
                      </div>
                      <input type="file" accept="image/*,application/pdf" onChange={e => set('payment_proof', e.target.files[0])} className="hidden" />
                    </label>
                  </Field>

                  <Field label="Transaction ID (optional)">
                    <input className={inp} value={form.transaction_id} onChange={e => set('transaction_id', e.target.value)} placeholder="e.g. TXN-1234567890" />
                  </Field>

                  <div className="p-4 rounded-xl bg-blue-500/8 border border-blue-500/20 text-sm text-blue-300">
                    📤 After upload, your payment will be <strong>Under Verification</strong>. Admin will confirm within 24 hours and activate your enrollment.
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/8">
            {step > 0 ? (
              <button onClick={back} className="px-6 py-2.5 rounded-xl font-semibold text-sm border border-white/10 text-white/70 hover:text-white hover:border-white/20 transition-all">
                ← Back
              </button>
            ) : (
              <button onClick={() => navigate('/home')} className="px-6 py-2.5 rounded-xl font-semibold text-sm text-white/40 hover:text-white/70 transition-all">
                Cancel
              </button>
            )}

            {step < 4 ? (
              <button onClick={next}
                disabled={step === 3 && programsLoading}
                className="px-8 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 disabled:opacity-50 transition-all text-white">
                {step === 3 ? (selectedProgram ? 'Continue to Payment →' : 'Select a Program →') : 'Next Step →'}
              </button>
            ) : (
              <button onClick={submit} disabled={loading || !form.payment_method}
                className="px-8 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2 text-white">
                {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                {loading ? 'Submitting...' : 'Submit Application'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
