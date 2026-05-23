import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { studentsAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Camera, User, Phone, Mail, MapPin, Calendar, Shield, FileText, Upload } from 'lucide-react';

const INITIAL = {
  full_name: '', date_of_birth: '', gender: 'M',
  parent_name: '', phone: '', email: '', address: '', status: 'active',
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

export default function StudentForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [form, setForm] = useState(INITIAL);
  const [photo, setPhoto] = useState(null);
  const [document, setDocument] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      studentsAPI.get(id).then(res => {
        const d = res.data;
        setForm({
          full_name: d.full_name, date_of_birth: d.date_of_birth,
          gender: d.gender, parent_name: d.parent_name,
          phone: d.phone, email: d.email || '', address: d.address, status: d.status,
        });
        if (d.photo) setPhotoPreview(d.photo);
      }).catch(() => toast.error('Failed to load student'));
    }
  }, [id, isEdit]);

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handlePhoto = e => {
    const file = e.target.files[0];
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (photo) fd.append('photo', photo);
    if (document) fd.append('document', document);

    try {
      if (isEdit) {
        await studentsAPI.update(id, fd);
        toast.success('Student updated successfully');
      } else {
        await studentsAPI.create(fd);
        toast.success('Student registered successfully');
      }
      navigate('/students');
    } catch (err) {
      const errors = err.response?.data;
      if (errors) Object.values(errors).flat().forEach(msg => toast.error(msg));
      else toast.error('Failed to save student');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/students')}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-white dark:hover:bg-white/8 dark:text-slate-400 dark:hover:text-white border border-slate-200 dark:border-white/10 transition-all"
        >
          <ArrowLeft size={17} />
        </button>
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Student' : 'Register Student'}</h1>
          <p className="page-subtitle">{isEdit ? 'Update student information' : 'Fill in the new student details'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Photo Upload */}
        <div className="glass-card p-6">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
            <Camera size={14} />
            Profile Photo
          </h3>
          <div className="flex items-center gap-5">
            <div className="relative flex-shrink-0">
              <div className="w-24 h-24 rounded-2xl overflow-hidden ring-2 ring-slate-200 dark:ring-white/10"
                style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(139,92,246,0.08))' }}>
                {photoPreview
                  ? <img src={photoPreview} alt="" className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center">
                      <User size={28} className="text-slate-300 dark:text-slate-600" />
                    </div>
                }
              </div>
              <label className="absolute -bottom-1 -right-1 w-7 h-7 rounded-xl flex items-center justify-center cursor-pointer transition-all hover:scale-110"
                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 2px 8px rgba(99,102,241,0.4)' }}>
                <Camera size={12} className="text-white" />
                <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
              </label>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Upload Photo</p>
              <p className="text-xs text-slate-400">JPG or PNG, max 5MB</p>
              <label className="btn-secondary text-xs mt-2 cursor-pointer">
                <Upload size={12} />
                Choose File
                <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
              </label>
            </div>
          </div>
        </div>

        {/* Personal Info */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <User size={14} />
            Personal Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <FormField label="Full Name" icon={User} required>
                <input name="full_name" value={form.full_name} onChange={handleChange}
                  className="input-field" placeholder="Student full name" required />
              </FormField>
            </div>
            <FormField label="Date of Birth" icon={Calendar} required>
              <input type="date" name="date_of_birth" value={form.date_of_birth} onChange={handleChange}
                className="input-field" required />
            </FormField>
            <FormField label="Gender" icon={User} required>
              <select name="gender" value={form.gender} onChange={handleChange} className="input-field">
                <option value="M">Male</option>
                <option value="F">Female</option>
              </select>
            </FormField>
            <FormField label="Parent / Guardian" icon={User} required>
              <input name="parent_name" value={form.parent_name} onChange={handleChange}
                className="input-field" placeholder="Parent or guardian name" required />
            </FormField>
            <FormField label="Phone" icon={Phone} required>
              <input name="phone" value={form.phone} onChange={handleChange}
                className="input-field" placeholder="+1234567890" required />
            </FormField>
            <FormField label="Email" icon={Mail}>
              <input type="email" name="email" value={form.email} onChange={handleChange}
                className="input-field" placeholder="student@email.com (optional)" />
            </FormField>
            <FormField label="Status" icon={Shield}>
              <select name="status" value={form.status} onChange={handleChange} className="input-field">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </FormField>
            <div className="sm:col-span-2">
              <FormField label="Address" icon={MapPin} required>
                <textarea name="address" value={form.address} onChange={handleChange}
                  className="input-field resize-none" rows={3} placeholder="Full residential address" required />
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField label="Document" icon={FileText}>
                <input type="file" onChange={e => setDocument(e.target.files[0])}
                  className="input-field" accept=".pdf,.jpg,.png,.doc,.docx" />
                <p className="text-xs text-slate-400 mt-1">Birth certificate, ID, or other supporting document</p>
              </FormField>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </>
            ) : (
              isEdit ? 'Update Student' : 'Register Student'
            )}
          </button>
          <button type="button" onClick={() => navigate('/students')} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
