import React, { useState } from 'react';
import { reportsAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { FileText, Download, CalendarDays, BarChart3, FileSpreadsheet, DollarSign, Users, Loader2 } from 'lucide-react';

const REPORTS = [
  {
    key: 'att_pdf',
    icon: FileText,
    color: { bg: 'rgba(99,102,241,0.08)', icon: '#6366f1', badge: 'rgba(99,102,241,0.1)', badgeText: '#4f46e5' },
    title: 'Attendance Report',
    format: 'PDF',
    description: 'Monthly student attendance log with face scan and manual records',
    fn: (p) => reportsAPI.attendancePdf(p),
    filename: 'Attendance_Report.pdf',
  },
  {
    key: 'att_excel',
    icon: FileSpreadsheet,
    color: { bg: 'rgba(16,185,129,0.08)', icon: '#10b981', badge: 'rgba(16,185,129,0.1)', badgeText: '#059669' },
    title: 'Attendance Report',
    format: 'Excel',
    description: 'Spreadsheet with color-coded attendance and summary rows',
    fn: (p) => reportsAPI.attendanceExcel(p),
    filename: 'Attendance_Report.xlsx',
  },
  {
    key: 'fees_pdf',
    icon: DollarSign,
    color: { bg: 'rgba(245,158,11,0.08)', icon: '#f59e0b', badge: 'rgba(245,158,11,0.1)', badgeText: '#d97706' },
    title: 'Fee Collection Report',
    format: 'PDF',
    description: 'Monthly payment summary with receipt numbers and status',
    fn: (p) => reportsAPI.feesPdf(p),
    filename: 'Fee_Report.pdf',
  },
  {
    key: 'salary_pdf',
    icon: Users,
    color: { bg: 'rgba(139,92,246,0.08)', icon: '#8b5cf6', badge: 'rgba(139,92,246,0.1)', badgeText: '#7c3aed' },
    title: 'Salary Report',
    format: 'PDF',
    description: 'Monthly coach salary status and detailed payment records',
    fn: (p) => reportsAPI.salaryPdf(p),
    filename: 'Salary_Report.pdf',
  },
];

function ReportCard({ report, month, loading, onDownload }) {
  const { icon: Icon, color, title, format, description } = report;
  return (
    <div className="glass-card p-5 flex items-start gap-4 group hover:shadow-glass-md transition-all duration-300">
      <div className="flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
        style={{ background: color.bg }}>
        <Icon size={20} style={{ color: color.icon }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">{title}</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider"
                style={{ background: color.badge, color: color.badgeText }}>
                {format}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{description}</p>
          </div>
          <button
            onClick={onDownload}
            disabled={loading}
            className="btn-primary text-sm flex-shrink-0 min-w-[110px] justify-center"
          >
            {loading ? (
              <><Loader2 size={14} className="animate-spin" />Generating</>
            ) : (
              <><Download size={14} />Download</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Reports() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [loadingMap, setLoadingMap] = useState({});

  const download = (report) => async () => {
    setLoadingMap(p => ({ ...p, [report.key]: true }));
    try {
      const res = await report.fn({ month });
      const ext = report.filename.split('.').pop();
      const mimeMap = {
        pdf: 'application/pdf',
        xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
      const url = URL.createObjectURL(new Blob([res.data], { type: mimeMap[ext] || 'application/octet-stream' }));
      const a = document.createElement('a');
      a.href = url; a.download = `${report.filename.replace('.', `_${month}.`)}`; a.click();
      URL.revokeObjectURL(url);
      toast.success('Download started');
    } catch {
      toast.error('Failed to generate report');
    } finally {
      setLoadingMap(p => ({ ...p, [report.key]: false }));
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="page-title flex items-center gap-2">
          <BarChart3 size={22} className="text-primary-500" />
          Reports
        </h1>
        <p className="page-subtitle">Export detailed reports as PDF or Excel</p>
      </div>

      {/* Month selector */}
      <div className="glass-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
            <CalendarDays size={16} className="text-primary-500" />
            Report Period
          </div>
          <div className="flex items-center gap-3">
            <input
              type="month"
              className="input-field w-auto"
              value={month}
              onChange={e => setMonth(e.target.value)}
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">All reports will be generated for this month</p>
          </div>
        </div>
      </div>

      {/* Reports Grid */}
      <div className="space-y-3">
        {REPORTS.map(r => (
          <ReportCard
            key={r.key}
            report={r}
            month={month}
            loading={loadingMap[r.key]}
            onDownload={download(r)}
          />
        ))}
      </div>

      {/* Info note */}
      <div className="alert-info text-sm">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(99,102,241,0.1)' }}>
          <FileText size={14} className="text-primary-500" />
        </div>
        <div>
          <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm">Report Generation</p>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
            Reports are generated in real-time from the latest data. Large reports may take a few seconds.
          </p>
        </div>
      </div>
    </div>
  );
}
