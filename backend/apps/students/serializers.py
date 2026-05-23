from rest_framework import serializers
from .models import Student


class StudentSerializer(serializers.ModelSerializer):
    age = serializers.SerializerMethodField()

    class Meta:
        model = Student
        fields = [
            'id', 'student_id', 'full_name', 'date_of_birth', 'age',
            'gender', 'parent_name', 'phone', 'email', 'address',
            'photo', 'document', 'status', 'joined_date',
        ]
        read_only_fields = ['student_id', 'joined_date']

    def get_age(self, obj):
        from django.utils import timezone
        today = timezone.now().date()
        dob = obj.date_of_birth
        return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))


class StudentListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Student
        fields = ['id', 'student_id', 'full_name', 'phone', 'gender',
                  'status', 'joined_date', 'photo']
