import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';
import NotificationBell from './NotificationBell';
import {
  LayoutDashboard, GraduationCap, Users, CreditCard,
  Clock, CheckSquare, FileText, LogOut, Menu, X, Moon, Sun,
  ChevronRight, Shield, Zap, ClipboardList, Banknote, UserCheck, Star, User,
} from 'lucide-react';

const navGroups = [
  {
    label: 'Overview',
    items: [
      { path: '/', icon: LayoutDashboard, label: 'Dashboard', color: '#6366f1', roles: ['super_admin', 'admin', 'coach'] },
    ],
  },
  {
    label: 'Academy',
    items: [
      { path: '/students',   icon: GraduationCap, label: 'Students',   color: '#10b981', roles: ['super_admin', 'admin'] },
      { path: '/coaches',    icon: Users,          label: 'Coaches',    color: '#3b82f6', roles: ['super_admin', 'admin'] },
      { path: '/attendance', icon: CheckSquare,    label: 'Attendance', color: '#8b5cf6', roles: ['super_admin', 'admin', 'coach'] },
    ],
  },
  {
    label: 'Scheduling',
    items: [
      { path: '/slots',    icon: Clock, label: 'Time Slots',       color: '#06b6d4', roles: ['super_admin', 'admin'] },
      { path: '/programs', icon: Star,  label: 'Academy Programs', color: '#f97316', roles: ['super_admin', 'admin'] },
    ],
  },
  {
    label: 'Enrollment',
    items: [
      { path: '/enrollments',          icon: ClipboardList, label: 'Enrollments',  color: '#a855f7', roles: ['super_admin', 'admin'] },
      { path: '/enrollments/payments', icon: Banknote,      label: 'Fee Approvals', color: '#ef4444', roles: ['super_admin', 'admin'] },
      { path: '/enrollments/assign',   icon: UserCheck,     label: 'Assign Coach', color: '#10b981', roles: ['super_admin', 'admin'] },
    ],
  },
  {
    label: 'Finance',
    items: [
      { path: '/fees',               icon: CreditCard, label: 'Fees',          color: '#f59e0b', roles: ['super_admin', 'admin'] },
      { path: '/fees/subscriptions', icon: ClipboardList, label: 'Subscriptions', color: '#8b5cf6', roles: ['super_admin', 'admin'] },
      { path: '/reports',            icon: FileText,   label: 'Reports',       color: '#64748b', roles: ['super_admin', 'admin'] },
    ],
  },
];

// Flat list for breadcrumb lookup
const allNavItems = navGroups.flatMap(g => g.items);

function NavItem({ item, isActive, collapsed }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.path}
      title={collapsed ? item.label : undefined}
      className={`group relative flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium transition-all duration-150 select-none
        ${isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
    >
      {/* Active background */}
      {isActive && (
        <div className="absolute inset-0 rounded-xl opacity-100"
          style={{ background: `${item.color}18`, border: `1px solid ${item.color}30` }} />
      )}

      {/* Icon */}
      <div className={`relative flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center transition-all
        ${isActive ? '' : 'group-hover:bg-white/5'}`}
        style={isActive ? { background: `${item.color}22` } : {}}>
        <Icon size={15} style={{ color: isActive ? item.color : undefined }}
          className={isActive ? '' : 'text-slate-500 group-hover:text-slate-300'} />
      </div>

      {!collapsed && (
        <span className="relative flex-1 truncate text-[13px]">{item.label}</span>
      )}

      {/* Active dot */}
      {!collapsed && isActive && (
        <div className="relative w-1.5 h-1.5 rounded-full flex-shrink-0"
          style={{ background: item.color }} />
      )}
    </Link>
  );
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { dark, toggleDark } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('See you next time!');
    navigate('/login');
  };

  const visibleGroups = navGroups.map(g => ({
    ...g,
    items: g.items.filter(item => item.roles.includes(user?.role)),
  })).filter(g => g.items.length > 0);

  const visibleNav = visibleGroups.flatMap(g => g.items);

  const currentPage =
    [...visibleNav]
      .sort((a, b) => b.path.length - a.path.length)
      .find(n => n.path === '/' ? location.pathname === '/' : location.pathname.startsWith(n.path))
    ?? (location.pathname === '/profile' ? { label: 'My Profile' } : null);

  const initials = (user?.full_name || user?.username || 'U')
    .split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

  const isActive = (item) =>
    item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path);

  const SidebarContent = ({ mobile = false }) => (
    <div className="flex flex-col h-full">

      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-4 ${collapsed && !mobile ? 'justify-center' : ''}`}>
        <div className="flex-shrink-0 w-9 h-9 rounded-full overflow-hidden ring-1 ring-white/15">
          <img src="/logo.jpg" alt="SFA" className="w-full h-full object-cover" />
        </div>
        {(!collapsed || mobile) && (
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-white leading-tight">Sialkot Football Academy</p>
            <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-widest mt-0.5">Management</p>
          </div>
        )}
        {mobile && (
          <button onClick={() => setMobileOpen(false)} className="ml-auto text-slate-400 hover:text-white p-1">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="mx-3 h-px bg-white/6 mb-1" />

      {/* Nav groups */}
      <nav className="flex-1 px-2 py-2 overflow-y-auto space-y-4">
        {visibleGroups.map(group => (
          <div key={group.label}>
            {/* Section label */}
            {(!collapsed || mobile) && (
              <p className="px-2.5 mb-1 text-[9px] font-bold text-slate-600 uppercase tracking-[0.12em]">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map(item => (
                <div key={item.path} onClick={() => mobile && setMobileOpen(false)}>
                  <NavItem item={item} isActive={isActive(item)} collapsed={collapsed && !mobile} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mx-3 h-px bg-white/6 mt-1" />

      {/* User footer */}
      <div className="p-3 space-y-1">
        {(!collapsed || mobile) && (
          <div className="flex items-center gap-3 px-2.5 py-2 mb-1 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-white truncate leading-tight">
                {user?.full_name || user?.username}
              </p>
              <p className="text-[10px] text-slate-500 capitalize flex items-center gap-1 mt-0.5">
                <Shield size={8} />
                {user?.role?.replace('_', ' ')}
              </p>
            </div>
          </div>
        )}
        {collapsed && !mobile && (
          <div className="flex justify-center mb-1">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
              {initials}
            </div>
          </div>
        )}

        <Link to="/profile" onClick={() => mobile && setMobileOpen(false)}
          className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-slate-500 hover:text-slate-200 hover:bg-white/5 transition-all ${collapsed && !mobile ? 'justify-center' : ''}`}
          title={collapsed && !mobile ? 'Profile' : undefined}>
          <User size={14} />
          {(!collapsed || mobile) && <span>My Profile</span>}
        </Link>

        <button onClick={handleLogout}
          className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium text-slate-500 hover:text-red-400 hover:bg-red-500/8 transition-all ${collapsed && !mobile ? 'justify-center' : ''}`}
          title={collapsed && !mobile ? 'Sign out' : undefined}>
          <LogOut size={14} />
          {(!collapsed || mobile) && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-surface-50 dark:bg-surface-950">

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 lg:hidden transform transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: 'linear-gradient(180deg, #0b0f1a 0%, #0f1420 100%)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
        <SidebarContent mobile />
      </aside>

      {/* Desktop sidebar */}
      <aside className={`hidden lg:flex flex-col flex-shrink-0 transition-all duration-300 ${collapsed ? 'w-[60px]' : 'w-56'}`}
        style={{ background: 'linear-gradient(180deg, #0b0f1a 0%, #0f1420 100%)', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
        <SidebarContent />
      </aside>

      {/* Main */}
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">

        {/* Header */}
        <header className="flex items-center gap-4 px-6 py-3 flex-shrink-0 bg-white/85 dark:bg-surface-900/90 backdrop-blur-xl border-b border-slate-200/60 dark:border-white/6">
          <div className="flex items-center">
            <button onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/8 transition-colors">
              <Menu size={20} />
            </button>
            <button onClick={() => setCollapsed(c => !c)}
              className="hidden lg:flex p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/8 transition-colors">
              <Menu size={20} />
            </button>
          </div>

          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-slate-400 hidden sm:block">Football Academy</span>
            {currentPage && (
              <>
                <ChevronRight size={14} className="text-slate-300 hidden sm:block flex-shrink-0" />
                <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">{currentPage.label}</span>
              </>
            )}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button onClick={toggleDark}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:hover:bg-white/8 dark:text-slate-400 dark:hover:text-white transition-all duration-150"
              title="Toggle dark mode">
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <NotificationBell />

            <button onClick={() => navigate('/profile')}
              className="w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br from-primary-500/30 to-violet-600/30 hover:from-primary-500/50 hover:to-violet-600/50 border border-primary-500/20 transition-all"
              title="My Profile">
              <span className="text-xs font-bold text-primary-300">{initials}</span>
            </button>

            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-primary-600 dark:text-primary-400"
              style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}>
              <Zap size={10} />
              Live
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6 animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
