import uuid
from datetime import date
from django.utils import timezone
from django.db.models import Sum, Count
from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny

from apps.accounts.permissions import IsAdmin

try:
    from .models import Payment, FeeInvoice, MonthlySubscription
    from .serializers import (
        PaymentSerializer, InitiatePaymentSerializer, ConfirmPaymentSerializer,
        FeeInvoiceSerializer, MonthlySubscriptionSerializer,
    )
    from .utils import generate_fee_slip_pdf, send_fee_confirmation_email
    _MODELS_OK = True
except Exception:
    _MODELS_OK = False

try:
    from apps.students.models import Student
except Exception:
    Student = None

try:
    from apps.enrollment.models import EnrollmentApplication
except Exception:
    EnrollmentApplication = None

try:
    from django.http import FileResponse
except Exception:
    FileResponse = None


def _safe_student(student_id):
    if Student is None:
        return None, Response({'error': 'Student model unavailable'}, status=503)
    try:
        return Student.objects.get(pk=student_id), None
    except Student.DoesNotExist:
        return None, Response({'error': 'Student not found'}, status=404)


def _active_enrollment(student):
    if EnrollmentApplication is None:
        return None
    return EnrollmentApplication.objects.filter(
        student=student, status='active'
    ).select_related('program').first()


# ── Fee Calculation ───────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdmin])
def calculate_fee(request):
    if not _MODELS_OK:
        return Response({'error': 'Models not ready — run migrations'}, status=503)

    student_id = request.query_params.get('student_id')
    month_str  = request.query_params.get('month', date.today().replace(day=1).isoformat())

    if not student_id:
        return Response({'error': 'student_id is required'}, status=400)

    student, err = _safe_student(student_id)
    if err:
        return err

    enrollment = _active_enrollment(student)
    program    = enrollment.program if enrollment else None
    fee_amount = float(enrollment.fee_at_enrollment or program.monthly_fee or 0) if enrollment else None

    try:
        m = date.fromisoformat(month_str)
    except ValueError:
        m = date.today().replace(day=1)

    already_paid = Payment.objects.filter(
        student=student, month__year=m.year, month__month=m.month, status='paid'
    ).first()

    # Check subscription status for this month
    sub = None
    if enrollment and _MODELS_OK:
        sub = MonthlySubscription.objects.filter(
            enrollment=enrollment, month__year=m.year, month__month=m.month
        ).first()

    photo_url = None
    if student.photo:
        try:
            photo_url = request.build_absolute_uri(student.photo.url)
        except Exception:
            pass

    return Response({
        'student':        student.full_name,
        'student_id':     student.student_id,
        'student_pk':     student.pk,
        'photo':          photo_url,
        'program':        program.title if program else None,
        'program_id':     program.id if program else None,
        'enrollment_id':  enrollment.id if enrollment else None,
        'fee_amount':     fee_amount,
        'message':        None if program else 'Student has no active enrollment — enter amount manually',
        'already_paid':   bool(already_paid),
        'existing_payment': PaymentSerializer(already_paid).data if already_paid else None,
        'subscription':   MonthlySubscriptionSerializer(sub).data if sub else None,
    })


# ── Initiate Payment ──────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAdmin])
def initiate_payment(request):
    if not _MODELS_OK:
        return Response({'error': 'Models not ready — run migrations'}, status=503)

    serializer = InitiatePaymentSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=400)

    data = serializer.validated_data
    student, err = _safe_student(data['student_id'])
    if err:
        return err

    month = data['month']
    mode  = data['payment_mode']

    total = data.get('custom_amount')
    enrollment = None
    program    = None

    if total is None:
        enrollment = _active_enrollment(student)
        if enrollment:
            program = enrollment.program
            total = enrollment.fee_at_enrollment or (enrollment.program.monthly_fee if enrollment.program else None)

    if not total:
        return Response({'error': 'Provide custom_amount or ensure student has an active enrollment'}, status=400)

    if enrollment is None:
        enrollment = _active_enrollment(student)

    ref = f"FA-{uuid.uuid4().hex[:8].upper()}"

    payment = Payment.objects.create(
        student=student,
        program=program,
        tuition_fee=total,
        amount=total,
        payment_mode=mode,
        month=month,
        status='pending',
        transaction_ref=ref,
        created_by=request.user,
        notes=data.get('notes', ''),
    )

    response_data = {
        'payment_id':      payment.id,
        'receipt_number':  payment.receipt_number,
        'slip_number':     payment.slip_number,
        'transaction_ref': ref,
        'amount':          float(total),
        'payment_mode':    mode,
        'student':         student.full_name,
        'student_id':      student.student_id,
        'month':           month.strftime('%B %Y'),
    }

    if mode == 'cash':
        payment.status  = 'paid'
        payment.paid_at = timezone.now()
        payment.save(update_fields=['status', 'paid_at'])
        send_fee_confirmation_email(payment)
        response_data['status']  = 'paid'
        response_data['payment'] = PaymentSerializer(payment).data

        # Auto-link subscription
        if enrollment:
            sub, _ = MonthlySubscription.ensure_for_month(enrollment, month.year, month.month)
            if sub.status != 'paid':
                sub.mark_paid(payment_obj=payment)

    return Response(response_data, status=201)


# ── Confirm Manual Payment ────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAdmin])
def confirm_payment(request, payment_id):
    if not _MODELS_OK:
        return Response({'error': 'Models not ready'}, status=503)
    try:
        payment = Payment.objects.select_related('student').get(pk=payment_id)
    except Payment.DoesNotExist:
        return Response({'error': 'Payment not found'}, status=404)

    if payment.status == 'paid':
        return Response({'error': 'Already confirmed'}, status=400)

    serializer = ConfirmPaymentSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=400)

    payment.status          = 'paid'
    payment.paid_at         = timezone.now()
    payment.transaction_ref = serializer.validated_data.get('transaction_ref', payment.transaction_ref)
    payment.notes           = serializer.validated_data.get('notes', payment.notes)
    payment.save()
    send_fee_confirmation_email(payment)

    # Auto-link subscription
    if payment.student:
        enrollment = _active_enrollment(payment.student)
        if enrollment:
            sub, _ = MonthlySubscription.ensure_for_month(
                enrollment, payment.month.year, payment.month.month
            )
            if sub.status != 'paid':
                sub.mark_paid(payment_obj=payment)

    return Response(PaymentSerializer(payment).data)


# ── Payment Records ───────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdmin])
def payment_detail(request, pk):
    if not _MODELS_OK:
        return Response({'error': 'Models not ready'}, status=503)
    try:
        payment = Payment.objects.select_related('student', 'program').get(pk=pk)
    except Payment.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)
    return Response(PaymentSerializer(payment).data)


@api_view(['GET'])
@permission_classes([IsAdmin])
def fee_slip_pdf(request, pk):
    if not _MODELS_OK or FileResponse is None:
        return Response({'error': 'Models not ready'}, status=503)
    try:
        payment = Payment.objects.select_related('student', 'program', 'created_by').get(pk=pk)
    except Payment.DoesNotExist:
        return Response({'error': 'Not found'}, status=404)

    buffer = generate_fee_slip_pdf(payment)
    return FileResponse(buffer, as_attachment=True,
                        filename=f'FeeSlip_{payment.slip_number}.pdf',
                        content_type='application/pdf')


# ── Pending Fees ──────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdmin])
def pending_fees(request):
    if not _MODELS_OK or Student is None:
        return Response({'month': '-', 'pending_count': 0, 'students': []})

    month_str = request.query_params.get('month', date.today().replace(day=1).isoformat())
    try:
        month = date.fromisoformat(month_str)
    except ValueError:
        month = date.today().replace(day=1)

    try:
        students = Student.objects.filter(status='active')
        paid_ids = Payment.objects.filter(
            month__year=month.year, month__month=month.month, status='paid'
        ).values_list('student_id', flat=True)
        pending = students.exclude(id__in=paid_ids)
        from apps.students.serializers import StudentListSerializer
        return Response({
            'month':         month.strftime('%B %Y'),
            'pending_count': pending.count(),
            'students':      StudentListSerializer(pending, many=True, context={'request': request}).data,
        })
    except Exception as e:
        return Response({'month': month.strftime('%B %Y'), 'pending_count': 0, 'students': [], 'error': str(e)})


# ── Fee Summary ───────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdmin])
def fee_summary(request):
    month_str = request.query_params.get('month', date.today().replace(day=1).isoformat())
    try:
        month = date.fromisoformat(month_str)
    except ValueError:
        month = date.today().replace(day=1)

    if not _MODELS_OK:
        return Response({'month': month.strftime('%B %Y'), 'total_collected': 0.0, 'payment_count': 0, 'by_mode': []})

    try:
        payments = Payment.objects.filter(month__year=month.year, month__month=month.month, status='paid')
        total    = payments.aggregate(total=Sum('amount'))['total'] or 0
        by_mode  = payments.values('payment_mode').annotate(count=Count('id'), amount=Sum('amount'))
        return Response({
            'month':           month.strftime('%B %Y'),
            'total_collected': float(total),
            'payment_count':   payments.count(),
            'by_mode':         list(by_mode),
        })
    except Exception:
        return Response({'month': month.strftime('%B %Y'), 'total_collected': 0.0, 'payment_count': 0, 'by_mode': []})


# ── Admin Payment List ────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdmin])
def admin_payments(request):
    if not _MODELS_OK:
        return Response({'count': 0, 'next': None, 'previous': None, 'results': {'total_collected': 0.0, 'payments': []}})

    try:
        qs = Payment.objects.select_related('student', 'program')

        if s := request.query_params.get('status'):
            qs = qs.filter(status=s)
        if m := request.query_params.get('payment_mode'):
            qs = qs.filter(payment_mode=m)
        if month_str := request.query_params.get('month'):
            try:
                m = date.fromisoformat(month_str + '-01')
                qs = qs.filter(month__year=m.year, month__month=m.month)
            except ValueError:
                pass
        if q := request.query_params.get('search'):
            qs = qs.filter(student__full_name__icontains=q)

        total     = qs.filter(status='paid').aggregate(total=Sum('amount'))['total'] or 0
        paginator = PageNumberPagination()
        paginator.page_size = 25
        page      = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response({
            'total_collected': float(total),
            'payments':        PaymentSerializer(page, many=True).data,
        })
    except Exception as e:
        return Response({'count': 0, 'next': None, 'previous': None,
                         'results': {'total_collected': 0.0, 'payments': [], 'error': str(e)}})


# ── FeeInvoice ─────────────────────────────────────────────────────────────────

class InvoiceListView(generics.ListAPIView):
    serializer_class   = FeeInvoiceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = FeeInvoice.objects.select_related('enrollment', 'paid_by').all()
        if s := self.request.query_params.get('status'):
            qs = qs.filter(status=s)
        if eid := self.request.query_params.get('enrollment'):
            qs = qs.filter(enrollment_id=eid)
        return qs


class InvoiceDetailView(generics.RetrieveAPIView):
    queryset           = FeeInvoice.objects.all()
    serializer_class   = FeeInvoiceSerializer
    permission_classes = [IsAuthenticated]


class InvoiceMarkPaidView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        try:
            invoice = FeeInvoice.objects.get(pk=pk)
        except FeeInvoice.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)
        if invoice.status == 'paid':
            return Response({'error': 'Already paid'}, status=400)
        invoice.mark_paid(user=request.user)
        notes = request.data.get('notes', '')
        if notes:
            invoice.notes = notes
            invoice.save(update_fields=['notes'])
        return Response(FeeInvoiceSerializer(invoice).data)


# ── Monthly Subscriptions ─────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAdmin])
def generate_subscriptions(request):
    if not _MODELS_OK:
        return Response({'error': 'Models not ready'}, status=503)
    count = MonthlySubscription.generate_current_month()
    return Response({'generated': count, 'month': date.today().strftime('%B %Y')}, status=201)


@api_view(['GET'])
@permission_classes([IsAdmin])
def subscription_list(request):
    """List all active students with their current-month subscription status."""
    if not _MODELS_OK or Student is None:
        return Response([])

    today    = date.today()
    students = Student.objects.filter(status='active').select_related(
        'enrollment__program'
    ).prefetch_related()

    result = []
    for student in students:
        enrollment = getattr(student, 'enrollment', None)
        if enrollment and enrollment.status != 'active':
            enrollment = None

        sub = None
        if enrollment:
            sub = MonthlySubscription.objects.filter(
                enrollment=enrollment,
                month__year=today.year,
                month__month=today.month,
            ).first()

        monthly_fee = 0.0
        if enrollment:
            monthly_fee = float(
                enrollment.fee_at_enrollment
                or (enrollment.program.monthly_fee if enrollment.program else 0)
                or 0
            )

        all_subs   = MonthlySubscription.objects.filter(enrollment=enrollment) if enrollment else []
        paid_count = sum(1 for s in all_subs if s.status == 'paid')
        pend_count = sum(1 for s in all_subs if s.status not in ('paid', 'waived'))

        days_remaining = None
        if sub and sub.status == 'paid':
            days_remaining = max(0, (sub.period_end - today).days)

        photo_url = None
        if student.photo:
            try:
                photo_url = request.build_absolute_uri(student.photo.url)
            except Exception:
                pass

        result.append({
            'student_pk':         student.pk,
            'student_id':         student.student_id,
            'student_name':       student.full_name,
            'student_phone':      student.phone,
            'photo':              photo_url,
            'enrollment_id':      enrollment.id if enrollment else None,
            'application_number': enrollment.application_number if enrollment else None,
            'program':            enrollment.program.title if (enrollment and enrollment.program) else None,
            'monthly_fee':        monthly_fee,
            'current_status':     sub.status if sub else ('no_enrollment' if not enrollment else 'not_generated'),
            'current_sub_id':     sub.id if sub else None,
            'current_paid_at':    sub.paid_at.isoformat() if (sub and sub.paid_at) else None,
            'days_remaining':     days_remaining,
            'months_paid':        paid_count,
            'months_pending':     pend_count,
            'period_end':         sub.period_end.isoformat() if sub else None,
        })

    return Response(result)


@api_view(['GET'])
@permission_classes([IsAdmin])
def subscription_status(request):
    """Full subscription history + status for one enrollment."""
    if not _MODELS_OK:
        return Response({'error': 'Models not ready'}, status=503)

    enrollment_id = request.query_params.get('enrollment_id')
    student_id_pk = request.query_params.get('student_id')

    enrollment = None
    if enrollment_id:
        try:
            enrollment = EnrollmentApplication.objects.select_related(
                'program', 'student'
            ).get(pk=enrollment_id, status='active')
        except EnrollmentApplication.DoesNotExist:
            return Response({'error': 'Active enrollment not found'}, status=404)
    elif student_id_pk:
        student, err = _safe_student(student_id_pk)
        if err:
            return err
        enrollment = EnrollmentApplication.objects.filter(
            student=student, status='active'
        ).select_related('program', 'student').first()

    if not enrollment:
        return Response({'error': 'No active enrollment found'}, status=404)

    today = date.today()
    MonthlySubscription.ensure_for_month(enrollment, today.year, today.month)

    subs         = MonthlySubscription.objects.filter(enrollment=enrollment).select_related('payment')
    current_sub  = subs.filter(month__year=today.year, month__month=today.month).first()
    paid_subs    = subs.filter(status='paid')
    pending_subs = subs.exclude(status__in=['paid', 'waived'])

    first_sub  = subs.last()
    sub_start  = first_sub.period_start if first_sub else today.replace(day=1)
    latest_paid = paid_subs.first()
    sub_end     = latest_paid.period_end if latest_paid else None

    days_remaining = None
    is_active      = False
    if current_sub and current_sub.status == 'paid':
        is_active      = True
        days_remaining = max(0, (current_sub.period_end - today).days)

    monthly_fee = float(
        enrollment.fee_at_enrollment
        or (enrollment.program.monthly_fee if enrollment.program else 0)
        or 0
    )

    return Response({
        'enrollment_id':      enrollment.id,
        'application_number': enrollment.application_number,
        'student_name':       enrollment.full_name,
        'student_pk':         enrollment.student.pk if enrollment.student else None,
        'student_id':         enrollment.student.student_id if enrollment.student else None,
        'program':            enrollment.program.title if enrollment.program else None,
        'monthly_fee':        monthly_fee,
        'is_active':          is_active,
        'subscription_start': sub_start.isoformat() if sub_start else None,
        'subscription_end':   sub_end.isoformat() if sub_end else None,
        'days_remaining':     days_remaining,
        'current_month': MonthlySubscriptionSerializer(current_sub).data if current_sub else None,
        'months_paid':    paid_subs.count(),
        'months_pending': pending_subs.count(),
        'history': MonthlySubscriptionSerializer(subs, many=True).data,
    })


@api_view(['PATCH'])
@permission_classes([IsAdmin])
def mark_subscription_paid(request, pk):
    if not _MODELS_OK:
        return Response({'error': 'Models not ready'}, status=503)
    try:
        sub = MonthlySubscription.objects.select_related(
            'enrollment__program', 'enrollment__student'
        ).get(pk=pk)
    except MonthlySubscription.DoesNotExist:
        return Response({'error': 'Subscription not found'}, status=404)

    if sub.status == 'paid':
        return Response({'error': 'Already paid'}, status=400)

    mode  = request.data.get('payment_mode', 'cash')
    notes = request.data.get('notes', '')

    enrollment = sub.enrollment
    student    = enrollment.student

    payment = None
    if student:
        payment = Payment.objects.create(
            student=student,
            program=enrollment.program,
            tuition_fee=sub.amount,
            amount=sub.amount,
            payment_mode=mode,
            month=sub.month,
            status='paid',
            paid_at=timezone.now(),
            created_by=request.user,
            notes=notes,
        )
        send_fee_confirmation_email(payment)

    sub.mark_paid(payment_obj=payment)
    return Response(MonthlySubscriptionSerializer(sub).data)
