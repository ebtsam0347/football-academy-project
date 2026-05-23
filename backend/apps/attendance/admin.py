from django.contrib import admin
from .models import StudentAttendance, CoachAttendance


@admin.register(StudentAttendance)
class StudentAttendanceAdmin(admin.ModelAdmin):
    list_display = ['student', 'date', 'status', 'marked_by', 'timestamp']
    list_filter = ['status', 'marked_by', 'date']
    date_hierarchy = 'date'


@admin.register(CoachAttendance)
class CoachAttendanceAdmin(admin.ModelAdmin):
    list_display = ['coach', 'date', 'status', 'marked_by', 'timestamp']
    list_filter = ['status', 'marked_by', 'date']
    date_hierarchy = 'date'
