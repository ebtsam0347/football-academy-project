from django.db import models
from apps.students.models import Student
from apps.coaches.models import Coach


class StudentAttendance(models.Model):
    STATUS_CHOICES = [
        ('present', 'Present'),
        ('absent',  'Absent'),
        ('late',    'Late'),
    ]
    MARKED_BY_CHOICES = [
        ('face_scan', 'Face Scan'),
        ('manual',    'Manual'),
        ('fee_rule',  'Fee Rule'),
    ]

    student      = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='attendance_records')
    date         = models.DateField()
    status       = models.CharField(max_length=10, choices=STATUS_CHOICES)
    marked_by    = models.CharField(max_length=10, choices=MARKED_BY_CHOICES)
    fee_enforced = models.BooleanField(default=False,
                       help_text='True when absent was auto-set because monthly fee was unpaid')
    timestamp    = models.DateTimeField(auto_now_add=True)
    notes        = models.TextField(blank=True)

    class Meta:
        unique_together = ['student', 'date']
        ordering = ['-date', 'student__full_name']

    def __str__(self):
        return f"{self.student.full_name} - {self.date} - {self.status}"


class CoachAttendance(models.Model):
    STATUS_CHOICES   = [('present', 'Present'), ('absent', 'Absent')]
    MARKED_BY_CHOICES = [('face_scan', 'Face Scan'), ('manual', 'Manual')]

    coach     = models.ForeignKey(Coach, on_delete=models.CASCADE, related_name='attendance_records')
    date      = models.DateField()
    status    = models.CharField(max_length=10, choices=STATUS_CHOICES)
    marked_by = models.CharField(max_length=10, choices=MARKED_BY_CHOICES)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ['coach', 'date']
        ordering = ['-date']

    def __str__(self):
        return f"{self.coach.full_name} - {self.date} - {self.status}"
