import io
from datetime import date
from django.http import FileResponse
from rest_framework import generics, status, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm

from apps.accounts.permissions import IsAdmin
from .models import Coach, SalaryRecord
from .serializers import CoachSerializer, CoachListSerializer, SalaryRecordSerializer


class CoachListCreateView(generics.ListCreateAPIView):
    queryset = Coach.objects.all()
    permission_classes = [IsAdmin]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['specialisation', 'status']
    search_fields = ['full_name', 'email', 'phone']

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return CoachListSerializer
        return CoachSerializer


class CoachDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Coach.objects.all()
    serializer_class = CoachSerializer
    permission_classes = [IsAdmin]


class SalaryHistoryView(generics.ListCreateAPIView):
    serializer_class = SalaryRecordSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        return SalaryRecord.objects.filter(coach_id=self.kwargs['pk'])

    def perform_create(self, serializer):
        coach = Coach.objects.get(pk=self.kwargs['pk'])
        serializer.save(coach=coach, base_salary=coach.monthly_salary)


@api_view(['POST'])
@permission_classes([IsAdmin])
def pay_salary(request, pk):
    try:
        record = SalaryRecord.objects.get(pk=pk, coach_id=request.data.get('coach_id', pk))
    except SalaryRecord.DoesNotExist:
        # Create for current month
        try:
            coach = Coach.objects.get(pk=pk)
        except Coach.DoesNotExist:
            return Response({'error': 'Coach not found'}, status=404)
        month_str = request.data.get('month', date.today().replace(day=1).isoformat())
        month = date.fromisoformat(month_str)
        deductions = float(request.data.get('deductions', 0))
        record = SalaryRecord.objects.create(
            coach=coach, month=month,
            base_salary=coach.monthly_salary,
            deductions=deductions,
            net_salary=coach.monthly_salary - deductions,
            status='paid', paid_date=date.today()
        )
        return Response(SalaryRecordSerializer(record).data)

    record.status = 'paid'
    record.paid_date = date.today()
    record.save()
    return Response(SalaryRecordSerializer(record).data)


@api_view(['GET'])
@permission_classes([IsAdmin])
def salary_slip_pdf(request, pk, month):
    try:
        record = SalaryRecord.objects.get(coach_id=pk, month=month + '-01')
    except SalaryRecord.DoesNotExist:
        return Response({'error': 'Salary record not found'}, status=404)

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4,
                            rightMargin=20*mm, leftMargin=20*mm,
                            topMargin=20*mm, bottomMargin=20*mm)
    styles = getSampleStyleSheet()
    elements = []

    title_style = ParagraphStyle('title', fontSize=18, fontName='Helvetica-Bold',
                                  textColor=colors.HexColor('#1e40af'), spaceAfter=6)
    elements.append(Paragraph("FOOTBALL ACADEMY", title_style))
    elements.append(Paragraph("SALARY SLIP", getSampleStyleSheet()['Heading2']))
    elements.append(Spacer(1, 8*mm))

    info_data = [
        ['Coach:', record.coach.full_name, 'Month:', record.month.strftime('%B %Y')],
        ['Specialisation:', record.coach.get_specialisation_display(), 'Status:', record.get_status_display()],
        ['Phone:', record.coach.phone, 'Paid Date:', str(record.paid_date or '-')],
    ]
    info_table = Table(info_data, colWidths=[35*mm, 65*mm, 30*mm, 40*mm])
    info_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('PADDING', (0, 0), (-1, -1), 4),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f0f4ff')),
        ('BACKGROUND', (2, 0), (2, -1), colors.HexColor('#f0f4ff')),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 8*mm))

    salary_data = [
        ['Description', 'Amount'],
        ['Base Salary', f"${record.base_salary:,.2f}"],
        ['Deductions', f"-${record.deductions:,.2f}"],
        ['Net Salary', f"${record.net_salary:,.2f}"],
    ]
    salary_table = Table(salary_data, colWidths=[120*mm, 50*mm])
    salary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e40af')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
        ('ROWBACKGROUNDS', (0, 1), (-1, -2), [colors.white, colors.HexColor('#f9f9f9')]),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#dbeafe')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('PADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(salary_table)

    doc.build(elements)
    buffer.seek(0)
    return FileResponse(buffer, as_attachment=True,
                        filename=f'Salary_Slip_{record.coach.full_name}_{month}.pdf',
                        content_type='application/pdf')
