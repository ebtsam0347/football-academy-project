import { useState, useEffect, useRef } from 'react';
import { profileAPI } from '../services/api';
import { User, Lock, Bell, Camera, Upload, Shield, Phone, Mail, MapPin, FileText } from 'lucide-react';

const NOTIF_TYPES = [
  { key: 'enrollment', label: 'Enrollment Updates',    icon: '📋' },
  { key: 'payment',    label: 'Payment Notifications', icon: '💳' },
  { key: 'assignment', label: 'Coach Assignments',     icon: '👥' },
  { key: 'attendance', label: 'Attendance Alerts',     icon: '✅' },
  { key: 'general',    label: 'General Announcements', icon: '📢' },
];

const ROLE_LABEL = {
  super_admin: 'Super Admin',
  admin:       'Admin / Operator',
  coach:       'Coach',
  student:     'Student',
  parent:      'Parent / Guardian',
};

function Toggle({ checked, onChange }) {
  return (
    <button onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-all ${checked ? 'bg-primary-600' : 'bg-slate-200 dark:bg-white/10'}`}>
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-all ${checked ? 'translate-x-5' : 'translate-x-0'} shadow-sm`} />
    </button>
  );
}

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

export default function Profile() {
  const [profile,  setProfile]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [tab,      setTab]      = useState('profile');
  const [success,  setSuccess]  = useState('');
  const [error,    setError]    = useState('');
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', phone: '',
    bio: '', emergency_contact_name: '', emergency_contact_phone: '',
  });
  const [pw,    setPw]    = useState({ current_password: '', new_password: '', confirm: '' });
  const [prefs, setPrefs] = useState({});

  useEffect(() => {
    profileAPI.get().then(({ data }) => {
      setProfile(data);
      setForm({
        first_name: data.first_name || '',
        last_name:  data.last_name  || '',
        email:      data.email      || '',
        phone:      data.phone      || '',
        bio:        data.bio        || '',
        emergency_contact_name:  data.emergency_contact_name  || '',
        emergency_contact_phone: data.emergency_contact_phone || '',
      });
      setPrefs(data.notification_preferences || {
        enrollment: true, payment: true, assignment: true, attendance: true, general: true,
      });
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const flash = (msg, isErr = false) => {
    if (isErr) setError(msg); else setSuccess(msg);
    setTimeout(() => { setSuccess(''); setError(''); }, 3500);
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      const { data } = await profileAPI.update(fd);
      setProfile(data);
      flash('Profile updated successfully');
    } catch { flash('Failed to update profile', true); }
    finally { setSaving(false); }
  };

  const handleAvatar = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const { data } = await profileAPI.uploadAvatar(file);
      setProfile(p => ({ ...p, profile_picture_url: data.profile_picture_url }));
      flash('Profile picture updated');
    } catch { flash('Failed to upload photo', true); }
  };

  const changePassword = async () => {
    if (pw.new_password !== pw.confirm)     { flash('Passwords do not match', true); return; }
    if (pw.new_password.length < 8)         { flash('Password must be at least 8 characters', true); return; }
    setPwSaving(true);
    try {
      await profileAPI.changePassword({ current_password: pw.current_password, new_password: pw.new_password });
      setPw({ current_password: '', new_password: '', confirm: '' });
      flash('Password changed successfully');
    } catch (err) {
      flash(err.response?.data?.current_password?.[0] || 'Failed to change password', true);
    } finally { setPwSaving(false); }
  };

  const savePrefs = async () => {
    try {
      await profileAPI.updateNotifPrefs(prefs);
      flash('Notification preferences saved');
    } catch { flash('Failed to save preferences', true); }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        {[...Array(4)].map((_, i) => <div key={i} className="glass-card h-16 animate-pulse" />)}
      </div>
    );
  }

  const initials = ((profile?.first_name?.[0] || '') + (profile?.last_name?.[0] || '') || profile?.username?.[0] || 'U').toUpperCase();

  const TABS = [
    { id: 'profile',       icon: User,   label: 'Profile' },
    { id: 'security',      icon: Lock,   label: 'Security' },
    { id: 'notifications', icon: Bell,   label: 'Notifications' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      <div>
        <h1 className="page-title">My Profile</h1>
        <p className="page-subtitle">Manage your account settings and preferences</p>
      </div>

      {success && (
        <div className="alert-success">
          <span className="text-emerald-600 dark:text-emerald-400">{success}</span>
        </div>
      )}
      {error && (
        <div className="alert-danger">
          <span className="text-red-600 dark:text-red-400">{error}</span>
        </div>
      )}

      {/* Avatar card */}
      <div className="glass-card p-6 flex items-center gap-6">
        <div className="relative group cursor-pointer flex-shrink-0" onClick={() => fileRef.current?.click()}>
          {profile?.profile_picture_url ? (
            <img
              src={profile.profile_picture_url?.startsWith('http') ? profile.profile_picture_url : `${process.env.REACT_APP_MEDIA_URL || 'http://localhost:8000'}${profile.profile_picture_url}`}
              alt="avatar"
              className="w-20 h-20 rounded-2xl object-cover ring-2 ring-primary-300 dark:ring-primary-500/30"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-black text-primary-600 dark:text-primary-300"
              style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.12) 0%, rgba(139,92,246,0.12) 100%)' }}>
              {initials}
            </div>
          )}
          <div className="absolute inset-0 rounded-2xl bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
            <Camera size={16} className="text-white" />
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatar} className="hidden" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xl font-bold text-slate-900 dark:text-white">{profile?.full_name}</div>
          <div className="flex items-center gap-2 mt-1">
            <span className="badge badge-processing">{ROLE_LABEL[profile?.role] || profile?.role}</span>
            <span className="text-slate-400 text-sm">@{profile?.username}</span>
          </div>
          {profile?.last_login && (
            <div className="text-xs text-slate-400 mt-1">
              Last login: {new Date(profile.last_login).toLocaleString('en-PK')}
            </div>
          )}
        </div>
        <label className="btn-secondary text-xs cursor-pointer flex-shrink-0">
          <Upload size={12} />
          Change Photo
          <input type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
        </label>
      </div>

      {/* Tab bar */}
      <div className="glass-card p-1 flex gap-1">
        {TABS.map(({ id, icon: Icon, label }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              tab === id ? 'btn-primary' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5'
            }`}>
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* ── PROFILE TAB ── */}
      {tab === 'profile' && (
        <div className="glass-card p-6 space-y-5">
          <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <User size={16} />
            Personal Information
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {[['First Name', 'first_name', 'text', User], ['Last Name', 'last_name', 'text', User],
              ['Email', 'email', 'email', Mail], ['Phone', 'phone', 'tel', Phone]].map(([label, key, type, Icon]) => (
              <div key={key}>
                <FormField label={label} icon={Icon}>
                  <input type={type} value={form[key]}
                    onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    className="input-field" />
                </FormField>
              </div>
            ))}
          </div>
          <FormField label="Bio" icon={FileText}>
            <textarea rows={3} value={form.bio}
              onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
              placeholder="A short bio about yourself..." className="input-field resize-none" />
          </FormField>

          <div className="pt-4 border-t border-slate-100 dark:border-white/8">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm flex items-center gap-2 mb-4">
              <Phone size={14} />
              Emergency Contact
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Contact Name" icon={User}>
                <input value={form.emergency_contact_name}
                  onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value }))}
                  className="input-field" />
              </FormField>
              <FormField label="Contact Phone" icon={Phone}>
                <input type="tel" value={form.emergency_contact_phone}
                  onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value }))}
                  className="input-field" />
              </FormField>
            </div>
          </div>

          <button onClick={saveProfile} disabled={saving} className="btn-primary w-full justify-center">
            {saving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      )}

      {/* ── SECURITY TAB ── */}
      {tab === 'security' && (
        <div className="glass-card p-6 space-y-5">
          <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Lock size={16} />
            Change Password
          </h2>
          {[['Current Password', 'current_password'], ['New Password', 'new_password'], ['Confirm New Password', 'confirm']].map(([label, key]) => (
            <FormField key={key} label={label} icon={Lock}>
              <input type="password" value={pw[key]}
                onChange={e => setPw(p => ({ ...p, [key]: e.target.value }))}
                className="input-field" />
            </FormField>
          ))}
          <button onClick={changePassword} disabled={pwSaving} className="btn-primary w-full justify-center">
            {pwSaving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {pwSaving ? 'Updating...' : 'Change Password'}
          </button>

          <div className="pt-4 border-t border-slate-100 dark:border-white/8">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Shield size={11} />
              Account Info
            </p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-xs text-slate-400">Username</div>
                <div className="text-slate-700 dark:text-slate-300 font-mono">{profile?.username}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Role</div>
                <div className="text-slate-700 dark:text-slate-300">{ROLE_LABEL[profile?.role]}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Member since</div>
                <div className="text-slate-700 dark:text-slate-300">
                  {profile?.date_joined ? new Date(profile.date_joined).toLocaleDateString() : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── NOTIFICATIONS TAB ── */}
      {tab === 'notifications' && (
        <div className="glass-card p-6 space-y-4">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Bell size={16} />
              Notification Preferences
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Choose which notifications you want to receive.</p>
          </div>
          <div className="space-y-3">
            {NOTIF_TYPES.map(({ key, label, icon }) => (
              <div key={key}
                className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-white/3 border border-slate-100 dark:border-white/8">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{icon}</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300 text-sm">{label}</span>
                </div>
                <Toggle checked={!!prefs[key]} onChange={v => setPrefs(p => ({ ...p, [key]: v }))} />
              </div>
            ))}
          </div>
          <button onClick={savePrefs} className="btn-primary w-full justify-center">
            Save Preferences
          </button>
        </div>
      )}
    </div>
  );
}
