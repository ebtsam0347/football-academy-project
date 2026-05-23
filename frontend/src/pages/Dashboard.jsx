import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { reportsAPI, enrollmentAPI } from '../services/api';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import {
  GraduationCap, Users, DollarSign, UserCheck, AlertTriangle,
  TrendingUp, Activity, Clock, ClipboardList, CheckSquare,
  FileText, ArrowRight, Plus, Banknote, BarChart2, Sparkles,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const PIE_COLORS = ['#6366f1', '#ef4444'];

function greet(name) {
  const h = new Date().getHours();
  const first = (name || 'Admin').split(' ')[0];
  if (h < 12) return `Good morning, ${first}`;
  if (h < 17) return `Good afternoon, ${first}`;
  return `Good evening, ${first}`;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card-strong rounded-xl px-4 py-3 text-sm shadow-glass-md">
      {label && <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-medium">
          {p.name}: <span className="font-bold">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3 w-24 rounded-full" />
          <div className="skeleton h-7 w-16 rounded-full" />
          <div className="skeleton h-2.5 w-32 rounded-full" />
        </div>
        <div className="skeleton w-12 h-12 rounded-2xl" />
      </div>
    </div>
  );
}

const QUICK_ACTIONS = [
  { label: 'Add Student', icon: Plus, to: '/students/new', color: '#6366f1', bg: 'rgba(99,102,241,0.10)' },
  { label: 'Attendance', icon: CheckSquare, to: '/attendance', color: '#10b981', bg: 'rgba(16,185,129,0.10)' },
  { label: 'Fee Payment', icon: Banknote, to: '/fees/pay', color: '#f59e0b', bg: 'rgba(245,158,11,0.10)' },
  { label: 'Enrollments', icon: ClipboardList, to: '/enrollments', color: '#8b5cf6', bg: 'rgba(139,92,246,0.10)' },
  { label: 'Reports', icon: FileText, to: '/reports', color: '#ef4444', bg: 'rgba(239,68,68,0.10)' },
  { label: 'Programs', icon: BarChart2, to: '/programs', color: '#06b6d4', bg: 'rgba(6,182,212,0.10)' },
];

const METHOD_COLORS = {
  Cash: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
  Online: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400',
  Bank: 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-400',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [enrollStats, setEnrollStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      reportsAPI.dashboard(),
      enrollmentAPI.adminStats().catch(() => ({ data: null })),
    ]).then(([dashRes, enrollRes]) => {
      setData(dashRes.data);
      setEnrollStats(enrollRes.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const attendanceTotal = data
    ? (data.attendance.today_present + data.attendance.today_absent)
    : 0;
  const attendanceRate = attendanceTotal > 0
    ? Math.round((data.attendance.today_present / attendanceTotal) * 100)
    : null;

  const pieData = data ? [
    { name: 'Present', value: data.attendance.today_present },
    { name: 'Absent', value: data.attendance.today_absent },
  ].filter(d => d.value > 0) : [];

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const pendingActions = data ? [
    data.fees.pending_count > 0 && {
      icon: DollarSign, color: '#f59e0b', bg: 'rgba(245,158,11,0.12)',
      title: 'Pending Fees',
      desc: `${data.fees.pending_count} students haven't paid this month`,
      to: '/fees',
    },
    data.salary?.unpaid_count > 0 && {
      icon: AlertTriangle, color: '#ef4444', bg: 'rgba(239,68,68,0.12)',
      title: 'Unpaid Salaries',
      desc: `${data.salary.unpaid_count} coach salary records pending`,
      to: '/coaches',
    },
    (enrollStats?.under_verification > 0 || enrollStats?.payment_pending > 0) && {
      icon: ClipboardList, color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)',
      title: 'Pending Enrollments',
      desc: `${(enrollStats?.under_verification || 0) + (enrollStats?.payment_pending || 0)} applications need review`,
      to: '/enrollments',
    },
  ].filter(Boolean) : [];

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Hero Header ── */}
      <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(139,92,246,0.06) 50%, rgba(16,185,129,0.05) 100%)' }}>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles size={14} className="text-primary-400" />
            <span className="text-xs font-semibold text-primary-500 dark:text-primary-400 uppercase tracking-widest">
              Football Academy
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {greet(user?.full_name || user?.username)}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{today}</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {attendanceRate !== null && (
            <div className="flex flex-col items-center px-5 py-2.5 rounded-2xl"
              style={{ background: 'rgba(16,185,129,0.10)', border: '1px solid rgba(16,185,129,0.18)' }}>
              <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{attendanceRate}%</span>
              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-500 uppercase tracking-wider">Today's Rate</span>
            </div>
          )}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-600 dark:text-emerald-400"
            style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)' }}>
            <Activity size={11} className="animate-pulse" />
            Live
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
        ) : data ? (
          <>
            <StatCard icon={GraduationCap} label="Active Students" value={data.students.total}
              color="blue" trend="up" trendValue="+3%" sub="enrolled this month" />
            <StatCard icon={Users} label="Active Coaches"
              value={data.coaches.total} color="green" sub="available coaches" />
            <StatCard icon={DollarSign} label="Monthly Collection"
              value={(data.fees.monthly_collected || 0).toLocaleString()}
              sub={`${data.fees.pending_count} pending payments`} color="yellow" />
            <StatCard icon={UserCheck} label="Today Present"
              value={data.attendance.today_present}
              sub={attendanceRate !== null ? `${attendanceRate}% attendance rate` : `${data.attendance.today_absent} absent`}
              color="purple" />
          </>
        ) : null}
      </div>

      {/* ── Quick Actions ── */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">Quick Actions</h3>
          <span className="text-xs text-slate-400">Jump to any section</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {QUICK_ACTIONS.map(({ label, icon: Icon, to, color, bg }) => (
            <Link key={to} to={to}
              className="group flex flex-col items-center gap-2 p-3 rounded-2xl transition-all duration-200 hover:-translate-y-0.5"
              style={{ background: bg, border: `1px solid ${color}22` }}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-110"
                style={{ background: `${color}18`, boxShadow: `0 4px 12px ${color}22` }}>
                <Icon size={16} style={{ color }} />
              </div>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 text-center leading-tight">{label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* ── Charts + Pending Actions ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* Attendance Donut */}
        <div className="glass-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">Today's Attendance</h3>
              <p className="text-xs text-slate-500 mt-0.5">Present vs absent students</p>
            </div>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(99,102,241,0.08)' }}>
              <UserCheck size={14} className="text-primary-500" />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-52">
              <div className="skeleton w-36 h-36 rounded-full" />
            </div>
          ) : pieData.length > 0 ? (
            <div className="relative">
              <ResponsiveContainer width="100%" height={210}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" cx="50%" cy="45%"
                    innerRadius={58} outerRadius={82} paddingAngle={4} startAngle={90} endAngle={-270}>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i]} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8}
                    formatter={(v) => <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">{v}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
              {/* Center label */}
              {attendanceRate !== null && (
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ top: '-12px' }}>
                  <span className="text-3xl font-black text-slate-900 dark:text-white">{attendanceRate}%</span>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">rate</span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-52 text-slate-400">
              <Clock size={28} className="mb-2 opacity-40" />
              <p className="text-sm">No attendance recorded yet</p>
            </div>
          )}

          {/* Summary pills */}
          {data && attendanceTotal > 0 && (
            <div className="flex gap-2 mt-1">
              <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl"
                style={{ background: 'rgba(99,102,241,0.08)' }}>
                <div className="w-2 h-2 rounded-full bg-primary-500" />
                <span className="text-xs text-slate-600 dark:text-slate-400">Present</span>
                <span className="ml-auto text-xs font-bold text-primary-600 dark:text-primary-400">
                  {data.attendance.today_present}
                </span>
              </div>
              <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl"
                style={{ background: 'rgba(239,68,68,0.08)' }}>
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span className="text-xs text-slate-600 dark:text-slate-400">Absent</span>
                <span className="ml-auto text-xs font-bold text-red-600 dark:text-red-400">
                  {data.attendance.today_absent}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Recent Payments */}
        <div className="glass-card p-6 lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">Recent Payments</h3>
              <p className="text-xs text-slate-500 mt-0.5">Latest fee transactions</p>
            </div>
            <Link to="/fees"
              className="flex items-center gap-1 text-xs font-semibold text-primary-500 hover:text-primary-600 transition-colors">
              View all <ArrowRight size={12} />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-3">
                    <div className="skeleton w-8 h-8 rounded-lg" />
                    <div className="space-y-1.5">
                      <div className="skeleton h-3 w-28 rounded-full" />
                      <div className="skeleton h-2.5 w-20 rounded-full" />
                    </div>
                  </div>
                  <div className="skeleton h-4 w-16 rounded-full" />
                </div>
              ))}
            </div>
          ) : !data?.recent_payments?.length ? (
            <div className="flex flex-col items-center justify-center h-36 text-slate-400">
              <TrendingUp size={24} className="mb-2 opacity-40" />
              <p className="text-sm">No recent payments</p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {data.recent_payments.map((p, i) => (
                <div key={i}
                  className="flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-slate-50 dark:hover:bg-white/4 transition-colors group">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
                      style={{ background: `linear-gradient(135deg, #6366f1, #8b5cf6)` }}>
                      {(p.student?.[0] || 'S').toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{p.student}</p>
                      <p className="text-[11px] text-slate-400 font-mono truncate">{p.receipt}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 flex-shrink-0 ml-3">
                    {p.method && (
                      <span className={`hidden sm:inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full ${METHOD_COLORS[p.method] || 'bg-slate-100 text-slate-600 dark:bg-white/8 dark:text-slate-400'}`}>
                        {p.method}
                      </span>
                    )}
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{p.amount?.toLocaleString()}</p>
                      <p className="text-[10px] text-slate-400">
                        {p.date ? new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Pending Actions ── */}
      {!loading && pendingActions.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={14} className="text-amber-500" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-white">Requires Attention</h3>
            <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}>
              {pendingActions.length}
            </span>
          </div>
          <div className={`grid grid-cols-1 gap-3 ${pendingActions.length >= 3 ? 'md:grid-cols-3' : pendingActions.length === 2 ? 'md:grid-cols-2' : ''}`}>
            {pendingActions.map(({ icon: Icon, color, bg, title, desc, to }, i) => (
              <Link key={i} to={to}
                className="group flex items-start gap-3.5 p-4 rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                style={{
                  background: `linear-gradient(135deg, ${color}0d 0%, ${color}07 100%)`,
                  borderColor: `${color}25`,
                }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-200 group-hover:scale-110"
                  style={{ background: bg }}>
                  <Icon size={16} style={{ color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-800 dark:text-white">{title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{desc}</p>
                </div>
                <ArrowRight size={14} className="text-slate-300 dark:text-slate-600 group-hover:text-slate-500 dark:group-hover:text-slate-400 flex-shrink-0 mt-0.5 transition-colors" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── All clear state ── */}
      {!loading && data && pendingActions.length === 0 && (
        <div className="flex items-center gap-3 p-4 rounded-2xl"
          style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)' }}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(16,185,129,0.15)' }}>
            <Activity size={15} className="text-emerald-500" />
          </div>
          <div>
            <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">All caught up!</p>
            <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-0.5">No pending actions — everything is up to date.</p>
          </div>
        </div>
      )}
    </div>
  );
}
