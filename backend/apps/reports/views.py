import io
from datetime import date
from django.db.models import Sum, Count
from django.http import FileResponse, HttpResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment

from apps.accounts.permissions import IsAdmin


def _safe_import_models():
    """Returns (Student, Coach, SalaryRecord, Payment, StudentAttendance, CoachAttendance) or Nones."""
    try:
        from apps.students.models import Student
        from apps.coaches.models import Coach, SalaryRecord
        from apps.fees.models import Payment
        from apps.attendance.models import StudentAttendance, CoachAttendance
        return Student, Coach, SalaryRecord, Payment, StudentAttendance, CoachAttendance
    except Exception:
        return None, None, None, None, None, None


@api_view(['GET'])
@permission_classes([IsAdmin])
def dashboard_summary(request):
    today = date.today()
    Student, Coach, SalaryRecord, Payment, StudentAttendance, CoachAttendance = _safe_import_models()

    def safe(fn, default=0):
        try:
            return fn()
        except Exception:
            return default

    total_students = safe(lambda: Student.objects.filter(status='active').count()) if Student else 0
    total_coaches = safe(lambda: Coach.objects.filter(status='available').count()) if Coach else 0

    monthly_fees = safe(lambda: Payment.objects.filter(
        month__year=today.year, month__month=today.month, status='paid'
    ).aggregate(total=Sum('amount'))['total'] or 0) if Payment else 0

    today_present = safe(lambda: StudentAttendance.objects.filter(date=today, status='present').count()) if StudentAttendance else 0
    today_absent = safe(lambda: StudentAttendance.objects.filter(date=today, status='absent').count()) if StudentAttendance else 0

    pending_fees_count = safe(lambda: Student.objects.filter(status='active').exclude(
        payments__month__year=today.year,
        payments__month__month=today.month,
        payments__status='paid'
    ).count()) if Student else 0

    unpaid_salaries = safe(lambda: SalaryRecord.objects.filter(status='unpaid').count()) if SalaryRecord else 0

    recent_payments = []
    if Payment:
        try:
            recent_payments = [
                {
                    'student': p.student.full_name,
                    'amount': float(p.amount),
                    'date': p.paid_at.isoformat() if p.paid_at else None,
                    'receipt': p.receipt_number,
                    'method': p.get_payment_mode_display(),
                }
                for p in Payment.objects.select_related('student').filter(
                    status='paid'
                ).order_by('-paid_at')[:5]
            ]
        except Exception:
            recent_payments = []

    return Response({
        'students': {'total': total_students},
        'coaches': {'total': total_coaches},
        'fees': {
            'monthly_collected': float(monthly_fees),
            'pending_count': pending_fees_count,
        },
        'attendance': {
            'today_present': today_present,
            'today_absent': today_absent,
            'date': today.isoformat(),
        },
        'salary': {'unpaid_count': unpaid_salaries},
        'recent_payments': recent_payments,
    })


def _table_style(header_color='#1e40af'):
    return TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor(header_color)),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f0f4ff')]),
        ('GRID', (0, 0), (-1, -1), 0.3, colors.grey),
        ('PADDING', (0, 0), (-1, -1), 4),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
    ])


@api_view(['GET'])
@permission_classes([IsAdmin])
def attendance_pdf(request):
    try:
        from apps.attendance.models import StudentAttendance
        month_str = request.query_params.get('month', '')
        from datetime import datetime
        m = datetime.strptime(month_str, '%Y-%m').date() if month_str else date.today().replace(day=1)
    except (ValueError, ImportError):
        m = date.today().replace(day=1)

    try:
        from apps.attendance.models import StudentAttendance
        records = StudentAttendance.objects.filter(
            date__year=m.year, date__month=m.month
        ).select_related('student').order_by('date', 'student__full_name')
    except Exception:
        records = []

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4),
                            rightMargin=15*mm, leftMargin=15*mm,
                            topMargin=15*mm, bottomMargin=15*mm)
    styles = getSampleStyleSheet()
    elements = []
    elements.append(Paragraph("FOOTBALL ACADEMY — Attendance Report", styles['Title']))
    elements.append(Paragraph(f"Month: {m.strftime('%B %Y')}", styles['Normal']))
    elements.append(Spacer(1, 6*mm))

    data = [['#', 'Date', 'Student ID', 'Student Name', 'Status', 'Marked By', 'Time']]
    for i, r in enumerate(records, 1):
        data.append([
            str(i), str(r.date), r.student.student_id, r.student.full_name,
            r.get_status_display(), r.get_marked_by_display(),
            r.timestamp.strftime('%H:%M') if r.timestamp else '-'
        ])

    if len(data) == 1:
        data.append(['', 'No records found', '', '', '', '', ''])

    col_widths = [10*mm, 25*mm, 30*mm, 60*mm, 20*mm, 25*mm, 20*mm]
    table = Table(data, colWidths=col_widths, repeatRows=1)
    table.setStyle(_table_style())
    elements.append(table)
    doc.build(elements)
    buffer.seek(0)
    return FileResponse(buffer, as_attachment=True,
                        filename=f'Attendance_{m.strftime("%Y-%m")}.pdf',
                        content_type='application/pdf')


@api_view(['GET'])
@permission_classes([IsAdmin])
def fees_pdf(request):
    try:
        from apps.fees.models import Payment
        month_str = request.query_params.get('month', '')
        from datetime import datetime
        m = datetime.strptime(month_str, '%Y-%m').date() if month_str else date.today().replace(day=1)
        payments = Payment.objects.filter(
            month__year=m.year, month__month=m.month
        ).select_related('student').order_by('-paid_at')
        total = payments.aggregate(total=Sum('amount'))['total'] or 0
    except Exception:
        payments = []
        total = 0
        m = date.today().replace(day=1)

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4),
                            rightMargin=15*mm, leftMargin=15*mm,
                            topMargin=15*mm, bottomMargin=15*mm)
    styles = getSampleStyleSheet()
    elements = []
    elements.append(Paragraph("FOOTBALL ACADEMY — Fee Collection Report", styles['Title']))
    elements.append(Paragraph(f"Month: {m.strftime('%B %Y')}  |  Total: PKR {float(total):,.2f}", styles['Normal']))
    elements.append(Spacer(1, 6*mm))

    data = [['#', 'Slip No', 'Student', 'Amount', 'Mode', 'Status', 'Paid At']]
    for i, p in enumerate(payments, 1):
        data.append([
            str(i), p.slip_number or p.receipt_number, p.student.full_name,
            f"PKR {float(p.amount):,.2f}", p.get_payment_mode_display(),
            p.get_status_display(),
            p.paid_at.strftime('%Y-%m-%d') if p.paid_at else '-'
        ])

    if len(data) == 1:
        data.append(['', 'No payments found', '', '', '', '', ''])

    col_widths = [10*mm, 38*mm, 60*mm, 28*mm, 25*mm, 20*mm, 29*mm]
    table = Table(data, colWidths=col_widths, repeatRows=1)
    table.setStyle(_table_style())
    elements.append(table)
    doc.build(elements)
    buffer.seek(0)
    return FileResponse(buffer, as_attachment=True,
                        filename=f'Fees_{m.strftime("%Y-%m")}.pdf',
                        content_type='application/pdf')


@api_view(['GET'])
@permission_classes([IsAdmin])
def salary_pdf(request):
    try:
        from apps.coaches.models import SalaryRecord
        month_str = request.query_params.get('month', '')
        from datetime import datetime
        m = datetime.strptime(month_str, '%Y-%m').date() if month_str else date.today().replace(day=1)
        records = SalaryRecord.objects.filter(
            month__year=m.year, month__month=m.month
        ).select_related('coach').order_by('coach__full_name')
    except Exception:
        records = []
        m = date.today().replace(day=1)

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4,
                            rightMargin=15*mm, leftMargin=15*mm,
                            topMargin=15*mm, bottomMargin=15*mm)
    styles = getSampleStyleSheet()
    elements = []
    elements.append(Paragraph("FOOTBALL ACADEMY — Salary Report", styles['Title']))
    elements.append(Paragraph(f"Month: {m.strftime('%B %Y')}", styles['Normal']))
    elements.append(Spacer(1, 6*mm))

    data = [['#', 'Coach', 'Specialisation', 'Base', 'Deductions', 'Net', 'Status', 'Paid']]
    for i, r in enumerate(records, 1):
        data.append([
            str(i), r.coach.full_name, r.coach.get_specialisation_display(),
            f"PKR {float(r.base_salary):,.2f}", f"PKR {float(r.deductions):,.2f}",
            f"PKR {float(r.net_salary):,.2f}", r.get_status_display(),
            str(r.paid_date or '-')
        ])

    if len(data) == 1:
        data.append(['', 'No salary records found', '', '', '', '', '', ''])

    col_widths = [8*mm, 42*mm, 32*mm, 24*mm, 28*mm, 24*mm, 18*mm, 24*mm]
    table = Table(data, colWidths=col_widths, repeatRows=1)
    table.setStyle(_table_style())
    elements.append(table)
    doc.build(elements)
    buffer.seek(0)
    return FileResponse(buffer, as_attachment=True,
                        filename=f'Salary_{m.strftime("%Y-%m")}.pdf',
                        content_type='application/pdf')


@api_view(['GET'])
@permission_classes([IsAdmin])
def attendance_excel(request):
    try:
        from apps.attendance.models import StudentAttendance
        month_str = request.query_params.get('month', '')
        from datetime import datetime
        m = datetime.strptime(month_str, '%Y-%m').date() if month_str else date.today().replace(day=1)
        records = StudentAttendance.objects.filter(
            date__year=m.year, date__month=m.month
        ).select_related('student').order_by('date', 'student__full_name')
    except Exception:
        records = []
        m = date.today().replace(day=1)

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = f"Attendance {m.strftime('%b %Y')}"

    header_font = Font(bold=True, color='FFFFFF')
    header_fill = PatternFill(start_color='1e40af', end_color='1e40af', fill_type='solid')
    center = Alignment(horizontal='center')

    headers = ['#', 'Date', 'Student ID', 'Student Name', 'Status', 'Marked By', 'Time']
    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = center

    for i, r in enumerate(records, 2):
        ws.cell(row=i, column=1, value=i - 1)
        ws.cell(row=i, column=2, value=str(r.date))
        ws.cell(row=i, column=3, value=r.student.student_id)
        ws.cell(row=i, column=4, value=r.student.full_name)
        ws.cell(row=i, column=5, value=r.get_status_display())
        ws.cell(row=i, column=6, value=r.get_marked_by_display())
        ws.cell(row=i, column=7, value=r.timestamp.strftime('%H:%M') if r.timestamp else '-')
        status_cell = ws.cell(row=i, column=5)
        if r.status == 'present':
            status_cell.fill = PatternFill(start_color='d1fae5', end_color='d1fae5', fill_type='solid')
        elif r.status == 'absent':
            status_cell.fill = PatternFill(start_color='fee2e2', end_color='fee2e2', fill_type='solid')
        elif r.status == 'late':
            status_cell.fill = PatternFill(start_color='fef3c7', end_color='fef3c7', fill_type='solid')

    for col in ws.columns:
        max_len = max((len(str(cell.value or '')) for cell in col), default=10)
        ws.column_dimensions[col[0].column_letter].width = min(max_len + 2, 40)

    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    response = HttpResponse(
        buffer.getvalue(),
        content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
    response['Content-Disposition'] = f'attachment; filename="Attendance_{m.strftime("%Y-%m")}.xlsx"'
    return response
