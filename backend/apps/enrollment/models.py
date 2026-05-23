import uuid
from django.db import models
from django.utils import timezone


def _gen_app_number():
    year = timezone.now().year
    count = EnrollmentApplication.objects.filter(
        application_number__startswith=f'ENR-{year}'
    ).count() + 1
    return f'ENR-{year}-{count:04d}'


class EnrollmentApplication(models.Model):
    STATUS_CHOICES = [
        ('payment_pending',    'Payment Pending Approval'),
        ('under_verification', 'Under Verification'),
        ('active',             'Active'),
        ('rejected',           'Rejected'),
    ]
    BLOOD_GROUP_CHOICES = [
        ('A+','A+'),('A-','A-'),('B+','B+'),('B-','B-'),
        ('AB+','AB+'),('AB-','AB-'),('O+','O+'),('O-','O-'),
        ('unknown','Unknown'),
    ]
    GENDER_CHOICES = [('M','Male'),('F','Female')]

    application_number = models.CharField(max_length=20, unique=True, blank=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='payment_pending')

    # Step 1 — Personal
    full_name     = models.CharField(max_length=200)
    father_name   = models.CharField(max_length=200)
    date_of_birth = models.DateField()
    age           = models.IntegerField(null=True, blank=True)
    gender        = models.CharField(max_length=1, choices=GENDER_CHOICES)
    cnic          = models.CharField(max_length=20, verbose_name='CNIC / B-Form')
    phone         = models.CharField(max_length=20)
    email         = models.EmailField(blank=True)
    address       = models.TextField()
    city          = models.CharField(max_length=100)
    photo         = models.ImageField(upload_to='enrollment/photos/', null=True, blank=True)

    # Step 2 — Medical
    blood_group             = models.CharField(max_length=10, choices=BLOOD_GROUP_CHOICES, default='unknown')
    allergies               = models.TextField(blank=True)
    medical_conditions      = models.TextField(blank=True)
    injury_history          = models.TextField(blank=True)
    emergency_medical_notes = models.TextField(blank=True)

    # Step 3 — Parent / Guardian
    parent_name      = models.CharField(max_length=200)
    parent_phone     = models.CharField(max_length=20)
    parent_whatsapp  = models.CharField(max_length=20, blank=True)
    parent_address   = models.TextField(blank=True)
    parent_cnic      = models.CharField(max_length=20, blank=True)
    parent_signature = models.ImageField(upload_to='enrollment/signatures/', null=True, blank=True)
    guardian_consent = models.BooleanField(default=False)

    # Program link
    program = models.ForeignKey(
        'programs.AcademyProgram', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='enrollments'
    )
    slot = models.ForeignKey(
        'slots.TimeSlot', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='enrollments'
    )

    # Fee snapshot (locked at enrollment time)
    fee_at_enrollment    = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True,
        help_text='Monthly fee locked from the program at enrollment'
    )
    admission_fee_amount = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True,
        help_text='Admission fee charged at enrollment (0 if waived)'
    )
    total_fee            = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True,
        help_text='Total payable = monthly fee + admission fee'
    )

    # Links
    student = models.OneToOneField(
        'students.Student', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='enrollment'
    )

    # Admin
    reviewed_by      = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='reviewed_enrollments'
    )
    reviewed_at      = models.DateTimeField(null=True, blank=True)
    admin_notes      = models.TextField(blank=True)
    rejection_reason = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.application_number} — {self.full_name}"

    def save(self, *args, **kwargs):
        if not self.application_number:
            self.application_number = _gen_app_number()
        if self.date_of_birth:
            today = timezone.now().date()
            self.age = (today - self.date_of_birth).days // 365
        super().save(*args, **kwargs)


class EnrollmentPayment(models.Model):
    METHOD_CHOICES = [
        ('cash',          'Cash'),
        ('bank_transfer', 'Bank Transfer'),
        ('easypaisa',     'EasyPaisa'),
        ('jazzcash',      'JazzCash'),
    ]
    STATUS_CHOICES = [
        ('pending',            'Pending'),
        ('under_verification', 'Under Verification'),
        ('approved',           'Approved'),
        ('rejected',           'Rejected'),
    ]

    enrollment      = models.ForeignKey(EnrollmentApplication, on_delete=models.CASCADE, related_name='payments')
    payment_method  = models.CharField(max_length=20, choices=METHOD_CHOICES)
    amount          = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    payment_proof   = models.ImageField(upload_to='enrollment/payment_proofs/', null=True, blank=True)
    transaction_id  = models.CharField(max_length=100, blank=True)
    notes           = models.TextField(blank=True)

    status      = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    reviewed_by = models.ForeignKey(
        'accounts.User', null=True, blank=True,
        on_delete=models.SET_NULL, related_name='reviewed_payments'
    )
    reviewed_at  = models.DateTimeField(null=True, blank=True)
    admin_notes  = models.TextField(blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-submitted_at']

    def __str__(self):
        return f"{self.enrollment.application_number} — {self.payment_method} — {self.status}"


class CoachAssignment(models.Model):
    enrollment    = models.ForeignKey(EnrollmentApplication, on_delete=models.CASCADE, related_name='assignments')
    coach         = models.ForeignKey('coaches.Coach', on_delete=models.CASCADE, related_name='student_assignments')
    slot          = models.ForeignKey('slots.TimeSlot', null=True, blank=True, on_delete=models.SET_NULL)
    training_days = models.JSONField(default=list, blank=True)
    start_date    = models.DateField(null=True, blank=True)
    is_active     = models.BooleanField(default=True)
    notes         = models.TextField(blank=True)
    assigned_by   = models.ForeignKey(
        'accounts.User', on_delete=models.SET_NULL, null=True,
        related_name='assignments_made'
    )
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-assigned_at']

    def __str__(self):
        return f"{self.enrollment.full_name} → {self.coach.full_name}"


class PerformanceNote(models.Model):
    enrollment = models.ForeignKey(EnrollmentApplication, on_delete=models.CASCADE, related_name='performance_notes')
    coach      = models.ForeignKey('coaches.Coach', on_delete=models.CASCADE)
    note       = models.TextField()
    rating     = models.IntegerField(null=True, blank=True)  # 1–5
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']


class Notification(models.Model):
    TYPE_CHOICES = [
        ('enrollment', 'Enrollment'), ('payment', 'Payment'),
        ('assignment', 'Assignment'), ('general', 'General'),
    ]
    user       = models.ForeignKey('accounts.User', null=True, blank=True, on_delete=models.CASCADE, related_name='notifications')
    enrollment = models.ForeignKey(EnrollmentApplication, null=True, blank=True, on_delete=models.CASCADE, related_name='notifications')
    type       = models.CharField(max_length=20, choices=TYPE_CHOICES, default='general')
    title      = models.CharField(max_length=200)
    message    = models.TextField()
    is_read    = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']


class AcademyPaymentInfo(models.Model):
    """Singleton — stores the academy's payment details shown to students."""
    bank_name        = models.CharField(max_length=100, default='HBL Bank')
    account_title    = models.CharField(max_length=100, default='Football Academy')
    account_number   = models.CharField(max_length=50, blank=True)
    iban             = models.CharField(max_length=50, blank=True, verbose_name='IBAN')
    easypaisa_number = models.CharField(max_length=20, blank=True, verbose_name='EasyPaisa Number')
    jazzcash_number  = models.CharField(max_length=20, blank=True, verbose_name='JazzCash Number')
    qr_code          = models.ImageField(upload_to='payment_qr/', null=True, blank=True, verbose_name='QR Code')
    notes            = models.TextField(blank=True, verbose_name='Additional Instructions')

    class Meta:
        verbose_name        = 'Academy Payment Info'
        verbose_name_plural = 'Academy Payment Info'

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def get_info(cls):
        obj, _ = cls.objects.get_or_create(pk=1, defaults={
            'bank_name': 'HBL Bank',
            'account_title': 'Football Academy',
        })
        return obj

    def __str__(self):
        return 'Academy Payment Details'
