from django.db import models
from django.utils import timezone


class AcademyProgram(models.Model):
    BADGE_CHOICES = [
        ('',        '—'),
        ('popular', 'Popular'),
        ('new',     'New'),
        ('limited', 'Limited Seats'),
        ('free',    'Free Trial'),
    ]
    BILLING_CHOICES = [
        ('calendar', 'Calendar Month (1st of next month)'),
        ('exact',    'Exact Date (same day next month)'),
    ]

    title               = models.CharField(max_length=200)
    description         = models.TextField()
    image               = models.ImageField(upload_to='programs/', null=True, blank=True)
    age_group           = models.CharField(max_length=50, help_text='e.g. 6–10, 11–15, 16–18')
    training_days       = models.JSONField(default=list, blank=True)
    start_time          = models.TimeField(null=True, blank=True)
    end_time            = models.TimeField(null=True, blank=True)

    # Fee
    monthly_fee         = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    # Admission fee
    admission_fee_enabled        = models.BooleanField(default=False)
    admission_fee_amount         = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    admission_fee_waiver_months  = models.PositiveIntegerField(
        null=True, blank=True,
        help_text='Waive admission fee for this many months after program creation (0 or blank = no waiver)'
    )

    # Billing cycle for recurring invoices
    billing_cycle       = models.CharField(max_length=20, choices=BILLING_CHOICES, default='calendar')

    total_seats         = models.PositiveIntegerField(default=30)
    available_seats     = models.PositiveIntegerField(default=30)
    is_visible          = models.BooleanField(default=True)
    is_active           = models.BooleanField(default=True)
    registration_deadline = models.DateField(null=True, blank=True)
    coaches             = models.ManyToManyField('coaches.Coach', blank=True, related_name='programs')
    badge               = models.CharField(max_length=20, choices=BADGE_CHOICES, blank=True)
    order               = models.PositiveIntegerField(default=0)
    created_at          = models.DateTimeField(auto_now_add=True)
    updated_at          = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', '-created_at']

    def __str__(self):
        return self.title

    def is_admission_waiver_active(self):
        """Return True if the admission fee is currently waived."""
        if not self.admission_fee_enabled:
            return False
        if not self.admission_fee_waiver_months:
            return False
        from datetime import timedelta
        waiver_days = self.admission_fee_waiver_months * 30
        waiver_end  = self.created_at + timedelta(days=waiver_days)
        return timezone.now() < waiver_end

    def effective_admission_fee(self):
        """Return the admission fee amount due right now (0 if waived)."""
        if not self.admission_fee_enabled or not self.admission_fee_amount:
            return 0
        if self.is_admission_waiver_active():
            return 0
        return float(self.admission_fee_amount)
