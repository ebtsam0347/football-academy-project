from rest_framework import serializers
from .models import Payment, FeeInvoice, MonthlySubscription


class PaymentSerializer(serializers.ModelSerializer):
    student_name        = serializers.CharField(source='student.full_name', read_only=True)
    student_id_code     = serializers.CharField(source='student.student_id', read_only=True)
    created_by_name     = serializers.CharField(source='created_by.username', read_only=True, allow_null=True)
    month_display       = serializers.SerializerMethodField()
    payment_mode_display = serializers.CharField(source='get_payment_mode_display', read_only=True)
    status_display      = serializers.CharField(source='get_status_display', read_only=True)
    program_title       = serializers.CharField(source='program.title', read_only=True, allow_null=True)
    subtotal            = serializers.ReadOnlyField()

    class Meta:
        model = Payment
        fields = [
            'id', 'student', 'student_name', 'student_id_code',
            'program', 'program_title',
            'tuition_fee', 'registration_fee', 'equipment_fee',
            'misc_charges', 'scholarship_discount', 'subtotal', 'amount',
            'payment_mode', 'payment_mode_display',
            'receipt_number', 'slip_number', 'month', 'month_display',
            'status', 'status_display',
            'transaction_ref',
            'paid_at', 'created_by', 'created_by_name',
            'notes', 'created_at', 'email_sent',
        ]
        read_only_fields = ['receipt_number', 'slip_number', 'created_at', 'student_id_code', 'student_name']

    def get_month_display(self, obj):
        return obj.month.strftime('%B %Y')


class InitiatePaymentSerializer(serializers.Serializer):
    student_id   = serializers.IntegerField()
    payment_mode = serializers.ChoiceField(choices=['cash', 'bank_transfer'])
    month        = serializers.DateField()
    custom_amount = serializers.DecimalField(max_digits=10, decimal_places=2, required=False)
    notes        = serializers.CharField(required=False, allow_blank=True)


class ConfirmPaymentSerializer(serializers.Serializer):
    transaction_ref = serializers.CharField()
    notes           = serializers.CharField(required=False, allow_blank=True)


class FeeInvoiceSerializer(serializers.ModelSerializer):
    enrollment_number = serializers.CharField(source='enrollment.application_number', read_only=True)
    student_name      = serializers.CharField(source='enrollment.full_name', read_only=True)
    paid_by_name      = serializers.SerializerMethodField()

    class Meta:
        model  = FeeInvoice
        fields = '__all__'
        read_only_fields = ['created_at', 'paid_at', 'paid_by']

    def get_paid_by_name(self, obj):
        return obj.paid_by.get_full_name() if obj.paid_by else None


class MonthlySubscriptionSerializer(serializers.ModelSerializer):
    month_display = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    payment_receipt = serializers.CharField(source='payment.receipt_number', read_only=True, allow_null=True)
    payment_mode    = serializers.CharField(source='payment.payment_mode', read_only=True, allow_null=True)

    class Meta:
        model  = MonthlySubscription
        fields = [
            'id', 'enrollment', 'month', 'month_display',
            'period_start', 'period_end', 'due_date',
            'amount', 'status', 'status_display',
            'payment', 'payment_receipt', 'payment_mode',
            'paid_at', 'notes', 'created_at',
        ]
        read_only_fields = ['created_at', 'paid_at']

    def get_month_display(self, obj):
        return obj.month.strftime('%B %Y')
