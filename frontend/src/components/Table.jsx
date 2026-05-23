import React from 'react';
import { Database } from 'lucide-react';

function SkeletonRow({ cols }) {
  return (
    <tr className="border-b border-slate-100/60 dark:border-white/5">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-4">
          <div className="skeleton h-3.5 rounded-full" style={{ width: `${60 + Math.random() * 30}%` }} />
        </td>
      ))}
    </tr>
  );
}

export default function Table({ columns, data, loading, emptyMsg = 'No records found', emptyIcon }) {
  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full text-sm min-w-[600px]">
        <thead>
          <tr className="border-b border-slate-200/60 dark:border-white/8">
            {columns.map(col => (
              <th key={col.key} className="table-header first:rounded-tl-xl last:rounded-tr-xl">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} cols={columns.length} />)
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-600">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
                    style={{ background: 'rgba(148,163,184,0.08)' }}>
                    {emptyIcon || <Database size={22} />}
                  </div>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-500">{emptyMsg}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-600 mt-1">No data to display</p>
                </div>
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr key={row.id ?? i} className="table-row">
                {columns.map(col => (
                  <td key={col.key} className="table-cell text-slate-700 dark:text-slate-300">
                    {col.render ? col.render(row) : (row[col.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
