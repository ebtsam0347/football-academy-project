from rest_framework import serializers
from .models import TimeSlot, CoachSlot, StudentSlot


class CoachSlotSerializer(serializers.ModelSerializer):
    coach_name = serializers.CharField(source='coach.full_name', read_only=True)
    coach_specialisation = serializers.CharField(source='coach.specialisation', read_only=True)

    class Meta:
        model = CoachSlot
        fields = ['id', 'coach', 'coach_name', 'coach_specialisation', 'assigned_date']


class StudentSlotSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_id = serializers.CharField(source='student.student_id', read_only=True)

    class Meta:
        model = StudentSlot
        fields = ['id', 'student', 'student_name', 'student_id', 'enrolled_date']


class TimeSlotSerializer(serializers.ModelSerializer):
    enrolled_count = serializers.ReadOnlyField()
    available_spots = serializers.ReadOnlyField()
    coach_name = serializers.SerializerMethodField()
    students = StudentSlotSerializer(source='student_slots', many=True, read_only=True)

    class Meta:
        model = TimeSlot
        fields = [
            'id', 'program', 'coach', 'coach_name',
            'name', 'start_time', 'end_time', 'capacity',
            'days', 'is_active', 'description',
            'enrolled_count', 'available_spots', 'students',
        ]

    def get_coach_name(self, obj):
        return obj.coach.full_name if obj.coach else None


class TimeSlotListSerializer(serializers.ModelSerializer):
    enrolled_count  = serializers.ReadOnlyField()
    available_spots = serializers.ReadOnlyField()
    coach_name      = serializers.SerializerMethodField()
    program_name    = serializers.SerializerMethodField()
    coaches         = CoachSlotSerializer(source='coach_assignments', many=True, read_only=True)

    class Meta:
        model = TimeSlot
        fields = [
            'id', 'program', 'program_name', 'coach', 'coach_name', 'coaches',
            'name', 'start_time', 'end_time', 'capacity',
            'days', 'is_active', 'enrolled_count', 'available_spots',
        ]

    def get_coach_name(self, obj):
        return obj.coach.full_name if obj.coach else None

    def get_program_name(self, obj):
        return obj.program.title if obj.program else None
