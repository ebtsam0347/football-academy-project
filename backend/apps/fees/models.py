import calendar as _cal
from datetime import date as _date
from django.db import models
from django.utils import timezone


class FeeInvoice(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('paid',    'Paid'),
        ('overdue', 'Overdue'),
        ('waived',  'Waived'),
    ]

    enrollment   = models.ForeignKey(
        'enrollment.EnrollmentApplication', on_delete=models.CASCADE, related_name='invoices'
    )
    amount       = models.DecimalField(max_digits=10, decimal_places=2)
    period_start = models.DateField()
    period_end   = models.DateField()
    due_date     = models.DateField()
    status       = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')

    paid_at  = models.DateTimeField(null=True, blank=True)
    paid_by  = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='invoices_paid'
    )
    notes      = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-period_start']

    def __str__(self):
        return f"Invoice {self.enrollment.application_number} — {self.period_start} ({self.status})"

    def mark_paid(self, user=None):
        self.status  = 'paid'
        self.paid_at = timezone.now()
        self.paid_by = user
        self.save(update_fields=['status', 'paid_at', 'paid_by'])


class Payment(models.Model):
    MODE_CHOICES = [
        ('cash',          'Cash'),
        ('bank_transfer', 'Bank Transfer'),
        ('easypaisa',     'Easypaisa'),
        ('jazzcash',      'JazzCash'),
    ]
    STATUS_CHOICES = [
        ('pending',    'Pending'),
        ('processing', 'Processing'),
        ('paid',       'Paid'),
        ('failed',     'Failed'),
        ('overdue',    'Overdue'),
    ]

    student  = models.ForeignKey('students.Student', on_delete=models.CASCADE, related_name='payments')
    program  = models.ForeignKey(
        'programs.AcademyProgram', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='fee_payments',
    )

    tuition_fee          = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    registration_fee     = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    equipment_fee        = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    misc_charges         = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    scholarship_discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    amount               = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    payment_mode    = models.CharField(max_length=20, choices=MODE_CHOICES, default='cash')
    receipt_number  = models.CharField(max_length=30, unique=True, blank=True)
    slip_number     = models.CharField(max_length=30, unique=True, blank=True)
    month           = models.DateField()
    status          = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending')
    transaction_ref = models.CharField(max_length=100, blank=True)

    paid_at    = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey('accounts.User', on_delete=models.SET_NULL, null=True, blank=True)
    notes      = models.TextField(blank=True)
    email_sent = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.receipt_number} — {self.student}"

    def save(self, *args, **kwargs):
        if not self.receipt_number:
            self.receipt_number = self._gen_unique('RCP')
        if not self.slip_number:
            self.slip_number = self._gen_unique('SLIP')
        super().save(*args, **kwargs)

    @classmethod
    def _gen_unique(cls, prefix):
        import uuid
        year   = timezone.now().year
        suffix = uuid.uuid4().hex[:6].upper()
        try:
            count = cls.objects.count() + 1
        except Exception:
            count = 1
        return f'{prefix}-{year}-{count:04d}-{suffix}'

    @property
    def subtotal(self):
        return (
            (self.tuition_fee or 0) + (self.registration_fee or 0) +
            (self.equipment_fee or 0) + (self.misc_charges or 0)
        )


class MonthlySubscription(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('paid',    'Paid'),
        ('overdue', 'Overdue'),
        ('waived',  'Waived'),
    ]

    enrollment   = models.ForeignKey(
        'enrollment.EnrollmentApplication', on_delete=models.CASCADE,
        related_name='subscriptions'
    )
    month        = models.DateField(help_text='First day of the billing month')
    period_start = models.DateField()
    period_end   = models.DateField()
    due_date     = models.DateField()
    amount       = models.DecimalField(max_digits=10, decimal_places=2)
    status       = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    payment      = models.OneToOneField(
        Payment, null=True, blank=True,
        on_delete=models.SET_NULL, related_name='subscription'
    )
    paid_at    = models.DateTimeField(null=True, blank=True)
    notes      = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [('enrollment', 'month')]
        ordering        = ['-month']

    def __str__(self):
        return f"{self.enrollment.application_number} — {self.month.strftime('%B %Y')} ({self.status})"

    def mark_paid(self, payment_obj=None):
        self.status  = 'paid'
        self.paid_at = timezone.now()
        if payment_obj is not None:
            self.payment = payment_obj
        self.save(update_fields=['status', 'paid_at', 'payment'])

    @classmethod
    def ensure_for_month(cls, enrollment, year, month_num):
        period_start = _date(year, month_num, 1)
        last_day     = _cal.monthrange(year, month_num)[1]
        period_end   = _date(year, month_num, last_day)
        due_date     = _date(year, month_num, min(5, last_day))
        amount       = float(
            enrollment.fee_at_enrollment
            or (enrollment.program.monthly_fee if enrollment.program else 0)
            or 0
        )
        sub, created = cls.objects.get_or_create(
            enrollment=enrollment,
            month=period_start,
            defaults={
                'period_start': period_start,
                'period_end':   period_end,
                'due_date':     due_date,
                'amount':       amount,
            }
        )
        return sub, created

    @classmethod
    def generate_current_month(cls):
        from apps.students.models import Student
        today    = timezone.now().date()
        students = Student.objects.filter(status='active').select_related('enrollment__program')
        count    = 0
        for student in students:
            enrollment = getattr(student, 'enrollment', None)
            if not enrollment or enrollment.status != 'active':
                continue
            _, created = cls.ensure_for_month(enrollment, today.year, today.month)
            if created:
                count += 1
        return count
