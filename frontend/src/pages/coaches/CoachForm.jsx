import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { coachesAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Camera, User, Phone, Mail, Calendar, DollarSign, Star, Upload } from 'lucide-react';

const INITIAL = {
  full_name: '', phone: '', email: '', specialisation: 'goalkeeper',
  experience: '', joining_date: '', monthly_salary: '', status: 'available',
};

function FormField({ label, icon: Icon, required, children }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
        {Icon && <Icon size={11} />}
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const SPECS = [
  { value: 'goalkeeper', label: 'Goalkeeper' },
  { value: 'striker', label: 'Striker' },
  { value: 'defense', label: 'Defense' },
  { value: 'midfielder', label: 'Midfielder' },
  { value: 'fitness', label: 'Fitness' },
  { value: 'head_coach', label: 'Head Coach' },
];

export default function CoachForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [form, setForm] = useState(INITIAL);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      coachesAPI.get(id).then(res => {
        const d = res.data;
        setForm({
          full_name: d.full_name, phone: d.phone, email: d.email,
          specialisation: d.specialisation, experience: d.experience,
          joining_date: d.joining_date, monthly_salary: d.monthly_salary, status: d.status,
        });
        if (d.photo) setPhotoPreview(d.photo);
      }).catch(() => toast.error('Failed to load coach'));
    }
  }, [id, isEdit]);

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (photo) fd.append('photo', photo);

    try {
      if (isEdit) {
        await coachesAPI.update(id, fd);
        toast.success('Coach updated successfully');
      } else {
        await coachesAPI.create(fd);
        toast.success('Coach added successfully');
      }
      navigate('/coaches');
    } catch (err) {
      const errors = err.response?.data;
      if (errors) Object.values(errors).flat().forEach(msg => toast.error(msg));
      else toast.error('Failed to save coach');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/coaches')}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-white dark:hover:bg-white/8 dark:text-slate-400 dark:hover:text-white border border-slate-200 dark:border-white/10 transition-all"
        >
          <ArrowLeft size={17} />
        </button>
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Coach' : 'Add Coach'}</h1>
          <p className="page-subtitle">{isEdit ? 'Update coach profile' : 'Add a new coach to the staff'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Photo */}
        <div className="glass-card p-6">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
            <Camera size={14} />
            Profile Photo
          </h3>
          <div className="flex items-center gap-5">
            <div className="relative flex-shrink-0">
              <div className="w-24 h-24 rounded-2xl overflow-hidden ring-2 ring-slate-200 dark:ring-white/10"
                style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(5,150,105,0.08))' }}>
                {photoPreview
                  ? <img src={photoPreview} alt="" className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center">
                      <User size={28} className="text-slate-300 dark:text-slate-600" />
                    </div>
                }
              </div>
              <label className="absolute -bottom-1 -right-1 w-7 h-7 rounded-xl flex items-center justify-center cursor-pointer transition-all hover:scale-110"
                style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 2px 8px rgba(16,185,129,0.4)' }}>
                <Camera size={12} className="text-white" />
                <input type="file" accept="image/*" className="hidden"
                  onChange={e => {
                    const f = e.target.files[0];
                    if (f) { setPhoto(f); setPhotoPreview(URL.createObjectURL(f)); }
                  }} />
              </label>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Upload Photo</p>
              <p className="text-xs text-slate-400">JPG or PNG, max 5MB</p>
              <label className="btn-secondary text-xs mt-2 cursor-pointer">
                <Upload size={12} />
                Choose File
                <input type="file" accept="image/*" className="hidden"
                  onChange={e => {
                    const f = e.target.files[0];
                    if (f) { setPhoto(f); setPhotoPreview(URL.createObjectURL(f)); }
                  }} />
              </label>
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <User size={14} />
            Coach Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FormField label="Full Name" icon={User} required>
                <input name="full_name" value={form.full_name} onChange={handleChange}
                  className="input-field" placeholder="Coach full name" required />
              </FormField>
            </div>
            <FormField label="Phone" icon={Phone} required>
              <input name="phone" value={form.phone} onChange={handleChange}
                className="input-field" placeholder="+1234567890" required />
            </FormField>
            <FormField label="Email" icon={Mail} required>
              <input type="email" name="email" value={form.email} onChange={handleChange}
                className="input-field" placeholder="coach@email.com" required />
            </FormField>
            <FormField label="Specialisation" icon={Star} required>
              <select name="specialisation" value={form.specialisation} onChange={handleChange} className="input-field">
                {SPECS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </FormField>
            <FormField label="Experience (years)" icon={Star} required>
              <input type="number" name="experience" value={form.experience} onChange={handleChange}
                className="input-field" min="0" placeholder="5" required />
            </FormField>
            <FormField label="Joining Date" icon={Calendar} required>
              <input type="date" name="joining_date" value={form.joining_date} onChange={handleChange}
                className="input-field" required />
            </FormField>
            <FormField label="Monthly Salary ($)" icon={DollarSign} required>
              <input type="number" name="monthly_salary" value={form.monthly_salary} onChange={handleChange}
                className="input-field" min="0" step="0.01" placeholder="2500.00" required />
            </FormField>
            <FormField label="Status" icon={User}>
              <select name="status" value={form.status} onChange={handleChange} className="input-field">
                <option value="available">Available</option>
                <option value="on_leave">On Leave</option>
              </select>
            </FormField>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </>
            ) : (
              isEdit ? 'Update Coach' : 'Add Coach'
            )}
          </button>
          <button type="button" onClick={() => navigate('/coaches')} className="btn-secondary">Cancel</button>
        </div>
      </form>
    </div>
  );
}
