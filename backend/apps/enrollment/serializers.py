from rest_framework import serializers
from .models import EnrollmentApplication, EnrollmentPayment, CoachAssignment, PerformanceNote


class EnrollmentPaymentSerializer(serializers.ModelSerializer):
    reviewed_by_name  = serializers.SerializerMethodField()
    enrollment_detail = serializers.SerializerMethodField()

    class Meta:
        model  = EnrollmentPayment
        fields = '__all__'
        read_only_fields = ['reviewed_by', 'reviewed_at', 'submitted_at']

    def get_reviewed_by_name(self, obj):
        return obj.reviewed_by.get_full_name() if obj.reviewed_by else None

    def get_enrollment_detail(self, obj):
        return {
            'application_number': obj.enrollment.application_number,
            'full_name':          obj.enrollment.full_name,
            'program':            obj.enrollment.program.title if obj.enrollment.program else None,
        }


class CoachAssignmentSerializer(serializers.ModelSerializer):
    coach_name = serializers.SerializerMethodField()
    slot_name  = serializers.SerializerMethodField()

    class Meta:
        model  = CoachAssignment
        fields = '__all__'
        read_only_fields = ['assigned_by', 'assigned_at']

    def get_coach_name(self, obj):
        return obj.coach.full_name if obj.coach else None

    def get_slot_name(self, obj):
        return str(obj.slot) if obj.slot else None


class PerformanceNoteSerializer(serializers.ModelSerializer):
    coach_name = serializers.SerializerMethodField()

    class Meta:
        model  = PerformanceNote
        fields = '__all__'

    def get_coach_name(self, obj):
        return obj.coach.full_name if obj.coach else None


class EnrollmentApplicationSerializer(serializers.ModelSerializer):
    payments              = EnrollmentPaymentSerializer(many=True, read_only=True)
    assignments           = CoachAssignmentSerializer(many=True, read_only=True)
    latest_payment_status = serializers.SerializerMethodField()
    program_title         = serializers.SerializerMethodField()
    slot_name             = serializers.SerializerMethodField()

    class Meta:
        model  = EnrollmentApplication
        fields = '__all__'
        read_only_fields = [
            'application_number', 'status', 'age', 'reviewed_by', 'reviewed_at',
            'student', 'fee_at_enrollment', 'admission_fee_amount', 'total_fee',
        ]

    def get_latest_payment_status(self, obj):
        p = obj.payments.first()
        return p.status if p else None

    def get_program_title(self, obj):
        return obj.program.title if obj.program else None

    def get_slot_name(self, obj):
        return str(obj.slot) if obj.slot else None


class EnrollmentListSerializer(serializers.ModelSerializer):
    latest_payment_status = serializers.SerializerMethodField()
    program_title         = serializers.SerializerMethodField()
    age                   = serializers.SerializerMethodField()

    class Meta:
        model  = EnrollmentApplication
        fields = [
            'id', 'application_number', 'full_name', 'father_name', 'phone',
            'city', 'gender', 'age', 'date_of_birth', 'status', 'latest_payment_status',
            'created_at', 'photo', 'program_title', 'program',
            'fee_at_enrollment', 'total_fee',
        ]

    def get_latest_payment_status(self, obj):
        p = obj.payments.first()
        return p.status if p else None

    def get_program_title(self, obj):
        return obj.program.title if obj.program else None

    def get_age(self, obj):
        from django.utils import timezone
        if obj.date_of_birth:
            return (timezone.now().date() - obj.date_of_birth).days // 365
        return obj.age


class PublicEnrollmentSerializer(serializers.ModelSerializer):
    class Meta:
        model   = EnrollmentApplication
        exclude = ['student', 'reviewed_by', 'reviewed_at', 'admin_notes', 'rejection_reason']
        read_only_fields = [
            'application_number', 'status', 'age',
            'fee_at_enrollment', 'admission_fee_amount', 'total_fee',
        ]
