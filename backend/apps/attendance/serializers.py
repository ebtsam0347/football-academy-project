from rest_framework import serializers
from .models import StudentAttendance, CoachAttendance


class StudentAttendanceSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_id = serializers.CharField(source='student.student_id', read_only=True)
    student_photo = serializers.ImageField(source='student.photo', read_only=True)

    class Meta:
        model = StudentAttendance
        fields = [
            'id', 'student', 'student_name', 'student_id', 'student_photo',
            'date', 'status', 'marked_by', 'fee_enforced', 'timestamp', 'notes',
        ]
        read_only_fields = ['timestamp']


class CoachAttendanceSerializer(serializers.ModelSerializer):
    coach_name = serializers.CharField(source='coach.full_name', read_only=True)
    coach_photo = serializers.ImageField(source='coach.photo', read_only=True)

    class Meta:
        model = CoachAttendance
        fields = [
            'id', 'coach', 'coach_name', 'coach_photo',
            'date', 'status', 'marked_by', 'timestamp',
        ]
        read_only_fields = ['timestamp']


class ManualAttendanceSerializer(serializers.Serializer):
    PERSON_CHOICES = [('student', 'Student'), ('coach', 'Coach')]
    person_type = serializers.ChoiceField(choices=PERSON_CHOICES)
    person_id = serializers.IntegerField()
    date = serializers.DateField()
    status = serializers.CharField()
    notes = serializers.CharField(required=False, allow_blank=True)
