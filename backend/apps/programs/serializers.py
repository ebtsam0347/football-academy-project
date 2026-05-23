from rest_framework import serializers
from .models import AcademyProgram


class ProgramCoachSerializer(serializers.Serializer):
    id             = serializers.IntegerField()
    full_name      = serializers.CharField()
    specialisation = serializers.CharField()
    photo          = serializers.ImageField()


class SlotSummarySerializer(serializers.Serializer):
    """Lightweight slot summary embedded in program response."""
    id         = serializers.IntegerField()
    name       = serializers.CharField()
    start_time = serializers.TimeField()
    end_time   = serializers.TimeField()
    days       = serializers.ListField()
    capacity   = serializers.IntegerField()
    coach_name = serializers.SerializerMethodField()

    def get_coach_name(self, obj):
        return obj.coach.full_name if obj.coach else None


class AcademyProgramSerializer(serializers.ModelSerializer):
    coaches_detail       = serializers.SerializerMethodField()
    timing               = serializers.SerializerMethodField()
    slots                = serializers.SerializerMethodField()
    admission_fee_waived = serializers.SerializerMethodField()
    effective_admission  = serializers.SerializerMethodField()

    class Meta:
        model  = AcademyProgram
        fields = '__all__'

    def get_coaches_detail(self, obj):
        return [
            {
                'id': c.id,
                'full_name': c.full_name,
                'specialisation': c.specialisation,
                'photo': c.photo.url if c.photo else None,
            }
            for c in obj.coaches.all()
        ]

    def get_timing(self, obj):
        first = obj.slots.filter(is_active=True).first()
        if first:
            return f"{first.start_time.strftime('%I:%M %p')} – {first.end_time.strftime('%I:%M %p')}"
        return None

    def get_slots(self, obj):
        from apps.slots.serializers import TimeSlotListSerializer
        return TimeSlotListSerializer(obj.slots.filter(is_active=True), many=True).data

    def get_admission_fee_waived(self, obj):
        return obj.is_admission_waiver_active()

    def get_effective_admission(self, obj):
        return obj.effective_admission_fee()


class AcademyProgramPublicSerializer(AcademyProgramSerializer):
    """Subset safe for unauthenticated callers."""
    class Meta(AcademyProgramSerializer.Meta):
        fields = [
            'id', 'title', 'description', 'image', 'age_group',
            'timing', 'monthly_fee',
            'admission_fee_enabled', 'admission_fee_amount',
            'admission_fee_waiver_months', 'admission_fee_waived', 'effective_admission',
            'billing_cycle', 'slots',
            'total_seats', 'available_seats',
            'registration_deadline', 'coaches_detail', 'badge',
        ]
