from django.contrib import admin
from .models import AcademyProgram


@admin.register(AcademyProgram)
class AcademyProgramAdmin(admin.ModelAdmin):
    list_display  = ['title', 'age_group', 'monthly_fee', 'available_seats', 'is_visible', 'is_active', 'order']
    list_filter   = ['is_visible', 'is_active', 'badge']
    list_editable = ['is_visible', 'is_active', 'order']
    search_fields = ['title', 'description', 'age_group']
    filter_horizontal = ['coaches']
