import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { coachesAPI } from '../../services/api';
import Table from '../../components/Table';
import toast from 'react-hot-toast';
import { Plus, Search, RefreshCw, Users, Filter, Edit2, Trash2, DollarSign, LayoutGrid, List, Star } from 'lucide-react';

const SPECS = [
  { value: '', label: 'All Specialisations' },
  { value: 'goalkeeper', label: 'Goalkeeper' },
  { value: 'striker', label: 'Striker' },
  { value: 'defense', label: 'Defense' },
  { value: 'midfielder', label: 'Midfielder' },
  { value: 'fitness', label: 'Fitness' },
  { value: 'head_coach', label: 'Head Coach' },
];

const specColors = {
  goalkeeper: { bg: 'rgba(99,102,241,0.08)', text: '#6366f1', badgeBg: 'bg-indigo-500/10', badgeText: 'text-indigo-500' },
  striker:    { bg: 'rgba(239,68,68,0.08)',   text: '#ef4444', badgeBg: 'bg-red-500/10',    badgeText: 'text-red-500' },
  defense:    { bg: 'rgba(245,158,11,0.08)',  text: '#f59e0b', badgeBg: 'bg-amber-500/10',  badgeText: 'text-amber-500' },
  midfielder: { bg: 'rgba(16,185,129,0.08)',  text: '#10b981', badgeBg: 'bg-emerald-500/10',badgeText: 'text-emerald-500' },
  fitness:    { bg: 'rgba(139,92,246,0.08)',  text: '#8b5cf6', badgeBg: 'bg-violet-500/10', badgeText: 'text-violet-500' },
  head_coach: { bg: 'rgba(249,115,22,0.08)',  text: '#f97316', badgeBg: 'bg-orange-500/10', badgeText: 'text-orange-500' },
};

function CoachAvatar({ coach, size = 'md' }) {
  const dim = size === 'lg' ? 'w-20 h-20 text-2xl rounded-2xl' : 'w-9 h-9 text-sm rounded-xl';
  return coach.photo
    ? <img src={coach.photo} alt="" className={`${dim} object-cover ring-2 ring-white dark:ring-white/10`} />
    : <div className={`${dim} flex items-center justify-center font-bold text-white flex-shrink-0`}
        style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
        {coach.full_name?.[0]}
      </div>;
}

function CoachCard({ coach, onDelete }) {
  const c = specColors[coach.specialisation] || { bg: 'rgba(148,163,184,0.08)', text: '#94a3b8', badgeBg: 'bg-slate-500/10', badgeText: 'text-slate-400' };
  const isAvailable = coach.status === 'available';

  return (
    <div className="glass-card overflow-hidden hover:shadow-glass-md transition-all duration-300 hover:-translate-y-0.5">
      {/* Colour accent bar */}
      <div className="h-1.5 w-full" style={{ background: c.text }} />

      <div className="p-5">
        {/* Avatar + name */}
        <div className="flex items-start gap-4 mb-4">
          <CoachAvatar coach={coach} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-slate-900 dark:text-white truncate">{coach.full_name}</p>
                <p className="text-xs text-slate-400 truncate">{coach.phone}</p>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex-shrink-0 ${isAvailable ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-slate-100 dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/10'}`}>
                {isAvailable ? 'Available' : 'On Leave'}
              </span>
            </div>
            {/* Specialisation */}
            <div className="mt-2">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full capitalize"
                style={{ background: c.bg, color: c.text }}>
                {coach.specialisation?.replace('_', ' ') || 'Coach'}
              </span>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/4 border border-slate-100 dark:border-white/6 text-center">
            <div className="flex items-center justify-center gap-1 text-slate-400 text-[10px] font-semibold uppercase tracking-wider mb-0.5">
              <Star size={9} /> Experience
            </div>
            <div className="font-black text-slate-800 dark:text-white text-sm">{coach.experience} <span className="text-xs font-medium text-slate-400">yrs</span></div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/4 border border-slate-100 dark:border-white/6 text-center">
            <div className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider mb-0.5">Monthly</div>
            <div className="font-black text-slate-800 dark:text-white text-sm">
              PKR <span className="text-xs font-medium">{parseFloat(coach.monthly_salary).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-white/5">
          <Link to={`/coaches/${coach.id}/edit`}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 transition-all">
            <Edit2 size={12} /> Edit
          </Link>
          <Link to={`/coaches/${coach.id}/salary`}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-accent-600 dark:text-accent-400 bg-accent-50 dark:bg-accent-500/10 hover:bg-accent-100 dark:hover:bg-accent-500/15 transition-all">
            <DollarSign size={12} /> Salary
          </Link>
          <button onClick={() => onDelete(coach.id, coach.full_name)}
            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all">
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CoachList() {
  const [coaches, setCoaches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [spec, setSpec] = useState('');
  const [view, setView] = useState('grid');

  const fetchCoaches = useCallback(() => {
    setLoading(true);
    coachesAPI.list({ search, specialisation: spec || undefined })
      .then(res => setCoaches(res.data.results || res.data))
      .catch(() => toast.error('Failed to load coaches'))
      .finally(() => setLoading(false));
  }, [search, spec]);

  useEffect(() => { fetchCoaches(); }, [fetchCoaches]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete coach ${name}? This cannot be undone.`)) return;
    try {
      await coachesAPI.delete(id);
      toast.success('Coach deleted');
      fetchCoaches();
    } catch { toast.error('Delete failed'); }
  };

  const columns = [
    {
      key: 'photo', label: '',
      render: r => <CoachAvatar coach={r} />
    },
    {
      key: 'full_name', label: 'Coach',
      render: r => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{r.full_name}</p>
          <p className="text-xs text-slate-400">{r.phone}</p>
        </div>
      )
    },
    {
      key: 'specialisation', label: 'Specialisation',
      render: r => {
        const c = specColors[r.specialisation] || { bg: 'rgba(148,163,184,0.08)', text: '#94a3b8' };
        return (
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full capitalize"
            style={{ background: c.bg, color: c.text }}>
            {r.specialisation?.replace('_', ' ')}
          </span>
        );
      }
    },
    {
      key: 'experience', label: 'Experience',
      render: r => <span className="text-sm text-slate-600 dark:text-slate-400">{r.experience} yrs</span>
    },
    {
      key: 'monthly_salary', label: 'Salary',
      render: r => (
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          PKR {parseFloat(r.monthly_salary).toLocaleString()}
        </span>
      )
    },
    {
      key: 'status', label: 'Status',
      render: r => (
        <span className={r.status === 'available' ? 'badge badge-active' : 'badge badge-inactive'}>
          {r.status === 'available' ? 'Available' : 'On Leave'}
        </span>
      )
    },
    {
      key: 'actions', label: 'Actions',
      render: r => (
        <div className="flex items-center gap-1">
          <Link to={`/coaches/${r.id}/edit`} title="Edit"
            className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition-all">
            <Edit2 size={14} />
          </Link>
          <Link to={`/coaches/${r.id}/salary`} title="Salary"
            className="p-1.5 rounded-lg text-slate-400 hover:text-accent-600 hover:bg-accent-50 dark:hover:bg-accent-500/10 transition-all">
            <DollarSign size={14} />
          </Link>
          <button onClick={() => handleDelete(r.id, r.full_name)} title="Delete"
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all">
            <Trash2 size={14} />
          </button>
        </div>
      )
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Users size={22} className="text-accent-500" />
            Coaches
          </h1>
          <p className="page-subtitle">{coaches.length} coaching staff members</p>
        </div>
        <Link to="/coaches/new" className="btn-primary self-start sm:self-auto">
          <Plus size={15} />
          Add Coach
        </Link>
      </div>

      <div className="glass-card p-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-4 border-b border-slate-100 dark:border-white/5">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input type="text" placeholder="Search coaches..." className="input-field pl-9"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="relative">
            <Filter size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select className="input-field pl-8 pr-4 w-[180px]" value={spec} onChange={e => setSpec(e.target.value)}>
              {SPECS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <button onClick={fetchCoaches} className="btn-ghost text-sm">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          {/* View toggle */}
          <div className="flex items-center gap-1 ml-auto p-1 rounded-xl bg-slate-100 dark:bg-white/5">
            <button onClick={() => setView('grid')}
              className={`p-1.5 rounded-lg transition-all ${view === 'grid' ? 'bg-white dark:bg-white/10 text-primary-600 dark:text-primary-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
              title="Card view">
              <LayoutGrid size={15} />
            </button>
            <button onClick={() => setView('table')}
              className={`p-1.5 rounded-lg transition-all ${view === 'table' ? 'bg-white dark:bg-white/10 text-primary-600 dark:text-primary-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}
              title="Table view">
              <List size={15} />
            </button>
          </div>
        </div>

        <div className="p-4">
          {view === 'grid' ? (
            loading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="glass-card h-56 animate-pulse" />
                ))}
              </div>
            ) : coaches.length === 0 ? (
              <div className="py-16 text-center text-slate-400">No coaches found</div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {coaches.map(c => (
                  <CoachCard key={c.id} coach={c} onDelete={handleDelete} />
                ))}
              </div>
            )
          ) : (
            <Table columns={columns} data={coaches} loading={loading} emptyMsg="No coaches found" />
          )}
        </div>
      </div>
    </div>
  );
}
