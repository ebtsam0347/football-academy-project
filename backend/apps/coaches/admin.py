from django.contrib import admin
from .models import Coach, SalaryRecord


@admin.register(Coach)
class CoachAdmin(admin.ModelAdmin):
    list_display = ['full_name', 'specialisation', 'experience', 'monthly_salary', 'status']
    list_filter = ['specialisation', 'status']
    search_fields = ['full_name', 'email', 'phone']


@admin.register(SalaryRecord)
class SalaryRecordAdmin(admin.ModelAdmin):
    list_display = ['coach', 'month', 'base_salary', 'deductions', 'net_salary', 'status']
    list_filter = ['status', 'month']
