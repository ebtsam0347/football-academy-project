from django.db import models


class Coach(models.Model):
    SPECIALISATION_CHOICES = [
        ('goalkeeper', 'Goalkeeper'),
        ('striker', 'Striker'),
        ('defense', 'Defense'),
        ('midfielder', 'Midfielder'),
        ('fitness', 'Fitness'),
        ('head_coach', 'Head Coach'),
    ]
    STATUS_CHOICES = [('available', 'Available'), ('on_leave', 'On Leave')]

    full_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    email = models.EmailField()
    photo = models.ImageField(upload_to='coaches/photos/', blank=True, null=True)
    specialisation = models.CharField(max_length=50, choices=SPECIALISATION_CHOICES)
    experience = models.IntegerField(help_text='Years of experience')
    joining_date = models.DateField()
    monthly_salary = models.DecimalField(max_digits=10, decimal_places=2)
    face_encoding = models.BinaryField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='available')

    class Meta:
        ordering = ['full_name']

    def __str__(self):
        return f"{self.full_name} ({self.get_specialisation_display()})"


class SalaryRecord(models.Model):
    STATUS_CHOICES = [('paid', 'Paid'), ('unpaid', 'Unpaid')]

    coach = models.ForeignKey(Coach, on_delete=models.CASCADE, related_name='salary_records')
    month = models.DateField()
    base_salary = models.DecimalField(max_digits=10, decimal_places=2)
    deductions = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    net_salary = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='unpaid')
    paid_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        unique_together = ['coach', 'month']
        ordering = ['-month']

    def __str__(self):
        return f"{self.coach.full_name} - {self.month.strftime('%b %Y')}"

    def save(self, *args, **kwargs):
        self.net_salary = self.base_salary - self.deductions
        super().save(*args, **kwargs)
