from django.urls import path
from .views import (face_scan_attendance, manual_attendance, students_today,
                    coaches_today, monthly_report, register_face, mark_fee_absents)

urlpatterns = [
    path('face-scan/',        face_scan_attendance, name='face-scan'),
    path('manual/',           manual_attendance,    name='manual-attendance'),
    path('students/today/',   students_today,       name='students-today'),
    path('coaches/today/',    coaches_today,        name='coaches-today'),
    path('report/',           monthly_report,       name='monthly-report'),
    path('register-face/',    register_face,        name='register-face'),
    path('mark-fee-absents/', mark_fee_absents,     name='mark-fee-absents'),
]
