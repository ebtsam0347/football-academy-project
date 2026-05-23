from django.db import models
from apps.students.models import Student
from apps.coaches.models import Coach


class TimeSlot(models.Model):
    program = models.ForeignKey(
        'programs.AcademyProgram', null=True, blank=True,
        on_delete=models.CASCADE, related_name='slots'
    )
    coach = models.ForeignKey(
        'coaches.Coach', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='program_slots'
    )
    name = models.CharField(max_length=100)
    start_time = models.TimeField()
    end_time = models.TimeField()
    capacity = models.IntegerField(default=20)
    days = models.JSONField(default=list)  # ["Monday","Tuesday"]
    is_active = models.BooleanField(default=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['start_time']

    def __str__(self):
        return f"{self.name} ({self.start_time} - {self.end_time})"

    @property
    def enrolled_count(self):
        return self.student_slots.count()

    @property
    def available_spots(self):
        return self.capacity - self.enrolled_count


class CoachSlot(models.Model):
    coach = models.ForeignKey(Coach, on_delete=models.CASCADE, related_name='coach_slots')
    slot = models.ForeignKey(TimeSlot, on_delete=models.CASCADE, related_name='coach_assignments')
    assigned_date = models.DateField()

    class Meta:
        unique_together = ['coach', 'slot']

    def __str__(self):
        return f"{self.coach.full_name} → {self.slot.name}"


class StudentSlot(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='student_slots')
    slot = models.ForeignKey(TimeSlot, on_delete=models.CASCADE, related_name='student_slots')
    enrolled_date = models.DateField(auto_now_add=True)

    class Meta:
        unique_together = ['student', 'slot']

    def __str__(self):
        return f"{self.student.full_name} → {self.slot.name}"
