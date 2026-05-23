from django.contrib import admin
from django.utils.html import format_html
from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display  = ['slip_number', 'receipt_number', 'student_link', 'program_title',
                     'amount_display', 'payment_mode', 'month', 'status_badge', 'paid_at', 'email_sent']
    list_filter   = ['status', 'payment_mode', 'month', 'email_sent']
    search_fields = ['receipt_number', 'slip_number', 'student__full_name', 'transaction_ref']
    readonly_fields = ['receipt_number', 'slip_number', 'created_at']
    date_hierarchy  = 'created_at'

    fieldsets = (
        ('Student', {'fields': ('student', 'program', 'month')}),
        ('Fee Breakdown', {'fields': (
            'tuition_fee', 'registration_fee', 'equipment_fee',
            'misc_charges', 'scholarship_discount', 'amount',
        )}),
        ('Payment', {'fields': (
            'payment_mode', 'status', 'transaction_ref', 'paid_at', 'email_sent',
        )}),
        ('Meta', {'fields': ('receipt_number', 'slip_number', 'created_by', 'notes', 'created_at')}),
    )

    def student_link(self, obj):
        return format_html('<a href="{}">{}</a>',
                           f'/admin/students/student/{obj.student_id}/change/',
                           obj.student.full_name)
    student_link.short_description = 'Student'

    def program_title(self, obj):
        return obj.program.title if obj.program else '—'
    program_title.short_description = 'Program'

    def amount_display(self, obj):
        return f"PKR {obj.amount:,.2f}"
    amount_display.short_description = 'Amount'

    def status_badge(self, obj):
        color_map = {'paid': 'green', 'pending': 'orange', 'processing': 'blue', 'failed': 'red', 'overdue': 'darkred'}
        color = color_map.get(obj.status, 'gray')
        return format_html('<span style="color:{};font-weight:bold">{}</span>', color, obj.get_status_display())
    status_badge.short_description = 'Status'
