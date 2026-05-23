from rest_framework import serializers
from .models import Coach, SalaryRecord


class CoachSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coach
        fields = [
            'id', 'full_name', 'phone', 'email', 'photo',
            'specialisation', 'experience', 'joining_date',
            'monthly_salary', 'status',
        ]


class CoachListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coach
        fields = ['id', 'full_name', 'phone', 'specialisation',
                  'experience', 'status', 'photo', 'monthly_salary']


class SalaryRecordSerializer(serializers.ModelSerializer):
    coach_name = serializers.CharField(source='coach.full_name', read_only=True)
    month_display = serializers.SerializerMethodField()

    class Meta:
        model = SalaryRecord
        fields = [
            'id', 'coach', 'coach_name', 'month', 'month_display',
            'base_salary', 'deductions', 'net_salary',
            'status', 'paid_date', 'notes',
        ]
        read_only_fields = ['net_salary']

    def get_month_display(self, obj):
        return obj.month.strftime('%B %Y')
