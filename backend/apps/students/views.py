import io
from django.http import FileResponse
from rest_framework import generics, status, filters
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from reportlab.lib.pagesizes import A6
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image as RLImage
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm

from apps.accounts.permissions import IsAdmin
from .models import Student
from .serializers import StudentSerializer, StudentListSerializer


class StudentListCreateView(generics.ListCreateAPIView):
    queryset = Student.objects.all()
    permission_classes = [IsAdmin]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'gender']
    search_fields = ['full_name', 'student_id', 'phone', 'email']
    ordering_fields = ['joined_date', 'full_name']

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return StudentListSerializer
        return StudentSerializer


class StudentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Student.objects.all()
    serializer_class = StudentSerializer
    permission_classes = [IsAdmin]


@api_view(['GET'])
@permission_classes([IsAdmin])
def student_id_card(request, pk):
    try:
        student = Student.objects.get(pk=pk)
    except Student.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A6,
                            rightMargin=10*mm, leftMargin=10*mm,
                            topMargin=10*mm, bottomMargin=10*mm)
    styles = getSampleStyleSheet()
    elements = []

    title_style = ParagraphStyle('title', fontSize=14, fontName='Helvetica-Bold',
                                  textColor=colors.HexColor('#1e40af'), spaceAfter=4)
    label_style = ParagraphStyle('label', fontSize=8, fontName='Helvetica-Bold', spaceAfter=1)
    value_style = ParagraphStyle('value', fontSize=9, fontName='Helvetica', spaceAfter=3)

    elements.append(Paragraph("FOOTBALL ACADEMY", title_style))
    elements.append(Paragraph("STUDENT ID CARD", ParagraphStyle('sub', fontSize=10,
                               fontName='Helvetica', spaceAfter=6)))
    elements.append(Spacer(1, 4*mm))

    if student.photo:
        try:
            img = RLImage(student.photo.path, width=25*mm, height=30*mm)
            elements.append(img)
        except Exception:
            pass

    elements.append(Spacer(1, 3*mm))

    data = [
        ['ID:', student.student_id],
        ['Name:', student.full_name],
        ['DOB:', str(student.date_of_birth)],
        ['Gender:', student.get_gender_display()],
        ['Phone:', student.phone],
        ['Parent:', student.parent_name],
        ['Status:', student.get_status_display()],
    ]
    table = Table(data, colWidths=[20*mm, 60*mm])
    table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('ROWBACKGROUNDS', (0, 0), (-1, -1), [colors.white, colors.HexColor('#f0f4ff')]),
        ('GRID', (0, 0), (-1, -1), 0.25, colors.grey),
        ('PADDING', (0, 0), (-1, -1), 3),
    ]))
    elements.append(table)

    doc.build(elements)
    buffer.seek(0)
    return FileResponse(buffer, as_attachment=True,
                        filename=f'ID_Card_{student.student_id}.pdf',
                        content_type='application/pdf')
