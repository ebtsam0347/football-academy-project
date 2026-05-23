from django.db import models
from django.utils import timezone


def generate_student_id():
    year = timezone.now().year
    from apps.students.models import Student
    count = Student.objects.filter(student_id__startswith=f'FA-{year}').count()
    return f'FA-{year}-{count + 1:03d}'


class Student(models.Model):
    GENDER_CHOICES = [('M', 'Male'), ('F', 'Female')]
    STATUS_CHOICES = [('active', 'Active'), ('inactive', 'Inactive')]

    student_id = models.CharField(max_length=20, unique=True, blank=True)
    full_name = models.CharField(max_length=100)
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=1, choices=GENDER_CHOICES)
    parent_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    email = models.EmailField(blank=True)
    address = models.TextField()
    photo = models.ImageField(upload_to='students/photos/', blank=True, null=True)
    document = models.FileField(upload_to='students/docs/', blank=True, null=True)
    face_encoding = models.BinaryField(blank=True, null=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='active')
    joined_date = models.DateField(auto_now_add=True)

    class Meta:
        ordering = ['-joined_date']

    def __str__(self):
        return f"{self.student_id} - {self.full_name}"

    def save(self, *args, **kwargs):
        if not self.student_id:
            from django.db import IntegrityError, transaction as db_transaction
            for _ in range(10):
                self.student_id = self._generate_id()
                sid = db_transaction.savepoint()
                try:
                    super().save(*args, **kwargs)
                    db_transaction.savepoint_commit(sid)
                    return
                except IntegrityError:
                    db_transaction.savepoint_rollback(sid)
                    self.student_id = ''
            raise IntegrityError('Could not generate a unique student ID after 10 attempts')
        super().save(*args, **kwargs)

    @staticmethod
    def _generate_id():
        year = timezone.now().year
        prefix = f'FA-{year}-'
        from apps.students.models import Student
        last = (
            Student.objects
            .filter(student_id__startswith=prefix)
            .order_by('-student_id')
            .values_list('student_id', flat=True)
            .first()
        )
        if last:
            try:
                last_num = int(last.split('-')[-1])
            except (ValueError, IndexError):
                last_num = 0
        else:
            last_num = 0
        return f'{prefix}{last_num + 1:03d}'
