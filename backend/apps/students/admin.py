from django.contrib import admin
from .models import Student


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ['student_id', 'full_name', 'phone', 'gender', 'status', 'joined_date']
    list_filter = ['status', 'gender']
    search_fields = ['student_id', 'full_name', 'phone']
    readonly_fields = ['student_id', 'joined_date']
