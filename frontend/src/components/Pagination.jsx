import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = [];
  const delta = 2;
  for (let i = Math.max(1, page - delta); i <= Math.min(totalPages, page + delta); i++) {
    pages.push(i);
  }

  return (
    <div className="flex items-center justify-center gap-1.5 mt-6 pt-4 border-t border-slate-100 dark:border-white/5">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400
                   hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/8
                   disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150"
      >
        <ChevronLeft size={14} /> Prev
      </button>

      <div className="flex items-center gap-1">
        {page > 3 && (
          <>
            <button onClick={() => onPageChange(1)} className="w-8 h-8 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/8 transition-all">1</button>
            {page > 4 && <span className="text-slate-300 dark:text-slate-600 text-xs px-1">···</span>}
          </>
        )}

        {pages.map(p => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all duration-150
              ${p === page
                ? 'text-white shadow-glow-indigo'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/8 hover:text-slate-900 dark:hover:text-white'
              }`}
            style={p === page ? {
              background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
              boxShadow: '0 2px 8px rgba(99,102,241,0.4)',
            } : {}}
          >
            {p}
          </button>
        ))}

        {page < totalPages - 2 && (
          <>
            {page < totalPages - 3 && <span className="text-slate-300 dark:text-slate-600 text-xs px-1">···</span>}
            <button onClick={() => onPageChange(totalPages)} className="w-8 h-8 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/8 transition-all">{totalPages}</button>
          </>
        )}
      </div>

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400
                   hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/8
                   disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150"
      >
        Next <ChevronRight size={14} />
      </button>
    </div>
  );
}
