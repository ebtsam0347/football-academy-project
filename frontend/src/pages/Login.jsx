import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { User, Lock, Eye, EyeOff, Zap, Shield, BarChart3 } from 'lucide-react';

export default function Login() {
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.username, form.password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: Shield, label: 'Secure Auth', desc: 'JWT-protected access' },
    { icon: BarChart3, label: 'Analytics', desc: 'Real-time insights' },
    { icon: Zap, label: 'Fast', desc: 'Instant responses' },
  ];

  return (
    <div className="min-h-screen relative flex overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 -z-10"
        style={{ background: 'linear-gradient(135deg, #0f1420 0%, #141929 40%, #0f1a2e 100%)' }} />
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full opacity-20 animate-float"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.6) 0%, transparent 70%)' }} />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full opacity-15 animate-float"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.5) 0%, transparent 70%)', animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/4 w-64 h-64 rounded-full opacity-10 animate-float"
          style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.5) 0%, transparent 70%)', animationDelay: '4s' }} />
        {/* Grid */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }} />
      </div>

      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12 relative">
        <div>
          <div className="flex items-center gap-3 mb-16">
            <div className="w-11 h-11 rounded-full overflow-hidden border border-white/15 flex-shrink-0">
              <img src="/logo.jpg" alt="SFA" className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="font-bold text-white text-sm tracking-tight">Sialkot Football Academy</p>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest">Management System</p>
            </div>
          </div>

          <h1 className="text-4xl font-bold text-white leading-tight mb-4">
            Manage your academy<br />
            <span className="text-gradient">with precision.</span>
          </h1>
          <p className="text-slate-400 text-base leading-relaxed max-w-sm">
            A complete platform for managing students, coaches, fees, attendance, and performance analytics.
          </p>

          <div className="mt-10 grid grid-cols-3 gap-4">
            {features.map(({ icon: Icon, label, desc }) => (
              <div key={label} className="p-4 rounded-2xl"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-3"
                  style={{ background: 'rgba(99,102,241,0.15)' }}>
                  <Icon size={15} className="text-primary-400" />
                </div>
                <p className="text-white text-xs font-semibold mb-0.5">{label}</p>
                <p className="text-slate-500 text-[10px]">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-slate-600 text-xs">
          Sialkot Football Academy © {new Date().getFullYear()} · All rights reserved
        </p>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md animate-slide-up">
          {/* Card */}
          <div className="rounded-3xl p-8 relative overflow-hidden"
            style={{
              background: 'rgba(255,255,255,0.06)',
              backdropFilter: 'blur(24px)',
              border: '1px solid rgba(255,255,255,0.10)',
              boxShadow: '0 32px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)',
            }}>
            {/* Subtle shine */}
            <div className="absolute top-0 left-0 right-0 h-px"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)' }} />

            {/* Mobile logo */}
            <div className="lg:hidden flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-full overflow-hidden border border-white/15 flex-shrink-0">
                <img src="/logo.jpg" alt="SFA" className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="font-bold text-white text-sm">Sialkot Football Academy</p>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest">Management System</p>
              </div>
            </div>

            <div className="mb-8">
              <h2 className="text-2xl font-bold text-white mb-1">Sign in</h2>
              <p className="text-slate-400 text-sm">Enter your credentials to access the dashboard</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Username</label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                    <User size={15} />
                  </div>
                  <input
                    type="text"
                    value={form.username}
                    onChange={e => setForm(p => ({ ...p, username: e.target.value }))}
                    placeholder="your.username"
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-sm font-medium text-white placeholder-slate-600
                               transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500/40"
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                    onFocus={e => { e.target.style.border = '1px solid rgba(99,102,241,0.5)'; e.target.style.background = 'rgba(99,102,241,0.08)'; }}
                    onBlur={e => { e.target.style.border = '1px solid rgba(255,255,255,0.08)'; e.target.style.background = 'rgba(255,255,255,0.05)'; }}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Password</label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                    <Lock size={15} />
                  </div>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                    placeholder="••••••••"
                    required
                    className="w-full pl-10 pr-12 py-3 rounded-xl text-sm font-medium text-white placeholder-slate-600
                               transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500/40"
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                    onFocus={e => { e.target.style.border = '1px solid rgba(99,102,241,0.5)'; e.target.style.background = 'rgba(99,102,241,0.08)'; }}
                    onBlur={e => { e.target.style.border = '1px solid rgba(255,255,255,0.08)'; e.target.style.background = 'rgba(255,255,255,0.05)'; }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl font-semibold text-sm text-white transition-all duration-200 mt-2
                           disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden"
                style={{
                  background: loading ? 'rgba(99,102,241,0.5)' : 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                  boxShadow: loading ? 'none' : '0 4px 20px rgba(99,102,241,0.4), inset 0 1px 0 rgba(255,255,255,0.15)',
                }}
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </span>
              </button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-600">
              <Shield size={11} />
              <span>Secured with JWT authentication</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
