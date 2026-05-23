from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    ROLE_CHOICES = [
        ('super_admin', 'Super Admin'),
        ('admin',       'Admin / Operator'),
        ('coach',       'Coach'),
        ('student',     'Student'),
        ('parent',      'Parent / Guardian'),
    ]
    role          = models.CharField(max_length=20, choices=ROLE_CHOICES, default='admin')
    phone         = models.CharField(max_length=20, blank=True)
    coach_profile = models.OneToOneField(
        'coaches.Coach', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='user_account'
    )

    # Profile
    profile_picture         = models.ImageField(upload_to='profiles/', null=True, blank=True)
    bio                     = models.TextField(blank=True)
    emergency_contact_name  = models.CharField(max_length=100, blank=True)
    emergency_contact_phone = models.CharField(max_length=20, blank=True)
    notification_preferences = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return f"{self.username} ({self.role})"

    def get_full_name(self):
        return f"{self.first_name} {self.last_name}".strip() or self.username

    def default_notification_prefs(self):
        return {
            'enrollment': True,
            'payment':    True,
            'assignment': True,
            'attendance': True,
            'general':    True,
        }
