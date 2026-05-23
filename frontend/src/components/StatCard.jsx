import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

const gradients = {
  blue:   { bg: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', shadow: 'rgba(99,102,241,0.35)', light: 'rgba(99,102,241,0.08)' },
  green:  { bg: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', shadow: 'rgba(16,185,129,0.35)',  light: 'rgba(16,185,129,0.08)' },
  yellow: { bg: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', shadow: 'rgba(245,158,11,0.35)',  light: 'rgba(245,158,11,0.08)' },
  red:    { bg: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', shadow: 'rgba(239,68,68,0.35)',   light: 'rgba(239,68,68,0.08)' },
  purple: { bg: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', shadow: 'rgba(139,92,246,0.35)', light: 'rgba(139,92,246,0.08)' },
  orange: { bg: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', shadow: 'rgba(249,115,22,0.35)', light: 'rgba(249,115,22,0.08)' },
};

export default function StatCard({ icon: Icon, emoji, label, value, sub, color = 'blue', trend, trendValue }) {
  const g = gradients[color] || gradients.blue;

  return (
    <div className="glass-card p-5 group hover:shadow-glass-md transition-all duration-300 hover:-translate-y-0.5 relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full opacity-5 transition-opacity duration-300 group-hover:opacity-10"
        style={{ background: g.bg }} />

      <div className="flex items-start justify-between gap-4 relative">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            {label}
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight mb-1">
            {value ?? '—'}
          </p>
          {sub && (
            <p className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1">
              {trend === 'up' && <TrendingUp size={11} className="text-emerald-500" />}
              {trend === 'down' && <TrendingDown size={11} className="text-red-500" />}
              {trend === 'flat' && <Minus size={11} className="text-slate-400" />}
              {trendValue && <span className={trend === 'up' ? 'text-emerald-500 font-medium' : trend === 'down' ? 'text-red-500 font-medium' : ''}>{trendValue}</span>}
              {sub}
            </p>
          )}
        </div>

        <div className="flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center text-white text-xl transition-transform duration-300 group-hover:scale-110"
          style={{ background: g.bg, boxShadow: `0 6px 16px ${g.shadow}` }}>
          {Icon ? <Icon size={20} /> : emoji}
        </div>
      </div>
    </div>
  );
}
