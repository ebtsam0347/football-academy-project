from django.urls import path
from .views import (dashboard_summary, attendance_pdf, fees_pdf,
                    salary_pdf, attendance_excel)

urlpatterns = [
    path('dashboard/summary/', dashboard_summary, name='dashboard-summary'),
    path('reports/attendance/pdf/', attendance_pdf, name='attendance-pdf'),
    path('reports/fees/pdf/', fees_pdf, name='fees-pdf'),
    path('reports/salary/pdf/', salary_pdf, name='salary-pdf'),
    path('reports/attendance/excel/', attendance_excel, name='attendance-excel'),
]
