from django.contrib import admin
from .models import (
    EnrollmentApplication, EnrollmentPayment, CoachAssignment,
    PerformanceNote, Notification, AcademyPaymentInfo,
)


class EnrollmentPaymentInline(admin.TabularInline):
    model         = EnrollmentPayment
    extra         = 0
    readonly_fields = ['submitted_at', 'reviewed_by', 'reviewed_at']


class CoachAssignmentInline(admin.TabularInline):
    model         = CoachAssignment
    extra         = 0
    readonly_fields = ['assigned_at', 'assigned_by']


@admin.register(EnrollmentApplication)
class EnrollmentApplicationAdmin(admin.ModelAdmin):
    list_display    = ['application_number', 'full_name', 'phone', 'city', 'status', 'created_at']
    list_filter     = ['status', 'gender', 'city']
    search_fields   = ['full_name', 'application_number', 'phone', 'email']
    readonly_fields = ['application_number', 'age', 'created_at', 'updated_at', 'reviewed_at']
    inlines         = [EnrollmentPaymentInline, CoachAssignmentInline]
    ordering        = ['-created_at']


@admin.register(EnrollmentPayment)
class EnrollmentPaymentAdmin(admin.ModelAdmin):
    list_display    = ['enrollment', 'payment_method', 'amount', 'status', 'submitted_at']
    list_filter     = ['status', 'payment_method']
    readonly_fields = ['submitted_at', 'reviewed_at']


@admin.register(CoachAssignment)
class CoachAssignmentAdmin(admin.ModelAdmin):
    list_display    = ['enrollment', 'coach', 'slot', 'is_active', 'assigned_at']
    list_filter     = ['is_active']
    readonly_fields = ['assigned_at']


@admin.register(PerformanceNote)
class PerformanceNoteAdmin(admin.ModelAdmin):
    list_display = ['enrollment', 'coach', 'rating', 'created_at']
    list_filter  = ['rating']


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ['title', 'type', 'user', 'is_read', 'created_at']
    list_filter  = ['type', 'is_read']


@admin.register(AcademyPaymentInfo)
class AcademyPaymentInfoAdmin(admin.ModelAdmin):
    fieldsets = [
        ('Bank Details', {'fields': ['bank_name', 'account_title', 'account_number', 'iban']}),
        ('Mobile Wallets', {'fields': ['easypaisa_number', 'jazzcash_number']}),
        ('QR Code & Notes', {'fields': ['qr_code', 'notes']}),
    ]

    def has_add_permission(self, request):
        return not AcademyPaymentInfo.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False
