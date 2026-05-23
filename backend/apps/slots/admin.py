from django.contrib import admin
from .models import TimeSlot, CoachSlot, StudentSlot


@admin.register(TimeSlot)
class TimeSlotAdmin(admin.ModelAdmin):
    list_display = ['name', 'start_time', 'end_time', 'capacity', 'is_active']


@admin.register(CoachSlot)
class CoachSlotAdmin(admin.ModelAdmin):
    list_display = ['coach', 'slot', 'assigned_date']


@admin.register(StudentSlot)
class StudentSlotAdmin(admin.ModelAdmin):
    list_display = ['student', 'slot', 'enrolled_date']
