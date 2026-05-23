import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { studentsAPI } from '../../services/api';
import Table from '../../components/Table';
import Pagination from '../../components/Pagination';
import toast from 'react-hot-toast';
import { Plus, Search, RefreshCw, GraduationCap, Filter, Trash2, Edit2, CreditCard, LayoutGrid, List } from 'lucide-react';

function Avatar({ student, size = 'md' }) {
  const dim = size === 'lg' ? 'w-16 h-16 text-xl rounded-2xl' : 'w-9 h-9 text-sm rounded-xl';
  return student.photo
    ? <img src={student.photo} alt="" className={`${dim} object-cover ring-2 ring-white dark:ring-white/10 shadow-sm`} />
    : <div className={`${dim} flex items-center justify-center font-bold text-white flex-shrink-0`}
        style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
        {student.full_name?.[0]}
      </div>;
}

function StudentCard({ student, onDelete, onIdCard }) {
  return (
    <div className="glass-card p-5 hover:shadow-glass-md transition-all duration-300 hover:-translate-y-0.5 flex flex-col gap-4">
      {/* Top row */}
      <div className="flex items-start gap-4">
        <Avatar student={student} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-slate-900 dark:text-white truncate">{student.full_name}</p>
              <p className="text-xs text-slate-400 truncate">{student.phone}</p>
            </div>
            <span className={`badge badge-${student.status} flex-shrink-0`}>{student.status}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/8 px-2 py-0.5 rounded-lg">
              {student.student_id}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/8 px-2 py-0.5 rounded-lg">
              {student.gender === 'M' ? '♂ Male' : '♀ Female'}
            </span>
          </div>
        </div>
      </div>

      {/* Footer row */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-white/5">
        <span className="text-xs text-slate-400">
          Joined {new Date(student.joined_date).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
        <div className="flex items-center gap-1">
          <Link to={`/students/${student.id}/edit`} title="Edit"
            className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition-all">
            <Edit2 size={14} />
          </Link>
          <button onClick={() => onIdCard(student.id)} title="ID Card"
            className="p-1.5 rounded-lg text-slate-400 hover:text-accent-600 hover:bg-accent-50 dark:hover:bg-accent-500/10 transition-all">
            <CreditCard size={14} />
          </button>
          <button onClick={() => onDelete(student.id, student.full_name)} title="Delete"
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StudentList() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [view, setView] = useState('grid');

  const fetchStudents = useCallback(() => {
    setLoading(true);
    studentsAPI.list({ search, status: filter || undefined, page })
      .then(res => {
        const d = res.data;
        if (d.results) {
          setStudents(d.results);
          setTotalPages(Math.ceil(d.count / 20));
          setTotal(d.count);
        } else {
          setStudents(d);
          setTotal(d.length);
        }
      })
      .catch(() => toast.error('Failed to load students'))
      .finally(() => setLoading(false));
  }, [search, filter, page]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    try {
      await studentsAPI.delete(id);
      toast.success('Student deleted');
      fetchStudents();
    } catch { toast.error('Delete failed'); }
  };

  const handleIdCard = async (id) => {
    try {
      const res = await studentsAPI.idcard(id);
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank');
    } catch { toast.error('Failed to generate ID card'); }
  };

  const columns = [
    {
      key: 'photo', label: '',
      render: r => <Avatar student={r} />
    },
    {
      key: 'student_id', label: 'ID',
      render: r => <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/8 px-2 py-1 rounded-lg">{r.student_id}</span>
    },
    {
      key: 'full_name', label: 'Student',
      render: r => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{r.full_name}</p>
          <p className="text-xs text-slate-400">{r.phone}</p>
        </div>
      )
    },
    {
      key: 'gender', label: 'Gender',
      render: r => <span className="text-xs text-slate-600 dark:text-slate-400">{r.gender === 'M' ? 'Male' : 'Female'}</span>
    },
    {
      key: 'status', label: 'Status',
      render: r => <span className={`badge badge-${r.status}`}>{r.status}</span>
    },
    {
      key: 'joined_date', label: 'Joined',
      render: r => <span className="text-xs text-slate-500">{new Date(r.joined_date).toLocaleDateString()}</span>
    },
    {
      key: 'actions', label: 'Actions',
      render: r => (
        <div className="flex items-center gap-1">
          <Link to={`/students/${r.id}/edit`} title="Edit"
            className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition-all">
            <Edit2 size={14} />
          </Link>
          <button onClick={() => handleIdCard(r.id)} title="ID Card"
            className="p-1.5 rounded-lg text-slate-400 hover:text-accent-600 hover:bg-accent-50 dark:hover:bg-accent-500/10 transition-all">
            <CreditCard size={14} />
          </button>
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <GraduationCap size={22} className="text-primary-500" />
            Students
          </h1>
          <p className="page-subtitle">{total} registered students</p>
        </div>
        <Link to="/students/new" className="btn-primary self-start sm:self-auto">
          <Plus size={15} />
          Add Student
        </Link>
      </div>

      {/* Controls */}
      <div className="glass-card p-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-4 border-b border-slate-100 dark:border-white/5">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input type="text" placeholder="Search name, ID, phone..." className="input-field pl-9"
              value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <div className="relative">
            <Filter size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <select className="input-field pl-8 pr-4 w-[150px]" value={filter}
              onChange={e => { setFilter(e.target.value); setPage(1); }}>
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <button onClick={fetchStudents} className="btn-ghost text-sm" title="Refresh">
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
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="glass-card p-5 h-36 animate-pulse" />
                ))}
              </div>
            ) : students.length === 0 ? (
              <div className="py-16 text-center text-slate-400">No students found</div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {students.map(s => (
                  <StudentCard key={s.id} student={s} onDelete={handleDelete} onIdCard={handleIdCard} />
                ))}
              </div>
            )
          ) : (
            <>
              <Table columns={columns} data={students} loading={loading} emptyMsg="No students found" />
            </>
          )}
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </div>
    </div>
  );
}
