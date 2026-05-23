from datetime import date
from django.utils import timezone
from django.db import transaction
from django.db.models import F
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from apps.students.models import Student
from apps.accounts.models import User
from apps.programs.models import AcademyProgram
from apps.fees.models import FeeInvoice
from .models import (
    EnrollmentApplication, EnrollmentPayment, CoachAssignment,
    PerformanceNote, Notification, AcademyPaymentInfo,
)
from .serializers import (
    PublicEnrollmentSerializer, EnrollmentApplicationSerializer,
    EnrollmentListSerializer, EnrollmentPaymentSerializer,
    CoachAssignmentSerializer, PerformanceNoteSerializer,
)


# ── Public: Academy payment details ───────────────────────────────────────────

class PublicPaymentInfoView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        info = AcademyPaymentInfo.get_info()
        return Response({
            'bank_name':        info.bank_name,
            'account_title':    info.account_title,
            'account_number':   info.account_number,
            'iban':             info.iban,
            'easypaisa_number': info.easypaisa_number,
            'jazzcash_number':  info.jazzcash_number,
            'qr_code':          request.build_absolute_uri(info.qr_code.url) if info.qr_code else None,
            'notes':            info.notes,
        })


# ── Public: Calculate fee breakdown ──────────────────────────────────────────

class PublicCalculateFeeView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        program_id = request.query_params.get('program_id')
        if not program_id:
            return Response({'error': 'program_id is required'}, status=400)

        try:
            program = AcademyProgram.objects.get(pk=program_id, is_active=True)
        except AcademyProgram.DoesNotExist:
            return Response({'error': 'Program not found'}, status=404)

        monthly_fee   = float(program.monthly_fee or 0)
        admission_fee = program.effective_admission_fee()
        total         = round(monthly_fee + admission_fee, 2)

        return Response({
            'monthly_fee':        monthly_fee,
            'admission_fee':      admission_fee,
            'admission_waived':   program.is_admission_waiver_active(),
            'total_fee':          total,
        })


# ── Public: Submit enrollment (with program + payment) ────────────────────────

class PublicEnrollmentCreateView(APIView):
    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        # --- Validate program selection ---
        program_id = request.data.get('program')
        if not program_id:
            return Response({'program': ['Please select a training program.']}, status=400)
        try:
            program_id = int(program_id)
        except (TypeError, ValueError):
            return Response({'program': ['Invalid program selection.']}, status=400)

        slot_id = request.data.get('slot')

        # --- Validate form fields ---
        ser = PublicEnrollmentSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)

        payment_method = request.data.get('payment_method', 'cash')
        is_online      = payment_method in ('bank_transfer', 'easypaisa', 'jazzcash')
        enrollment_status = 'under_verification' if is_online else 'payment_pending'

        with transaction.atomic():
            # Lock program row to prevent race conditions on seat booking
            try:
                program = AcademyProgram.objects.select_for_update().get(
                    pk=program_id, is_active=True, is_visible=True
                )
            except AcademyProgram.DoesNotExist:
                return Response({'program': ['This program is no longer available.']}, status=400)

            if program.available_seats <= 0:
                return Response({
                    'program': [f'"{program.title}" has no seats available. Please choose another program.']
                }, status=400)

            # Calculate fee snapshot
            monthly_fee   = float(program.monthly_fee or 0)
            admission_fee = program.effective_admission_fee()
            total_fee     = round(monthly_fee + admission_fee, 2)

            # Create enrollment — seat is now reserved
            enrollment = ser.save(
                status               = enrollment_status,
                program              = program,
                slot_id              = slot_id or None,
                fee_at_enrollment    = monthly_fee,
                admission_fee_amount = admission_fee or None,
                total_fee            = total_fee,
            )

            # Decrement available seats atomically
            AcademyProgram.objects.filter(pk=program.pk).update(
                available_seats=F('available_seats') - 1
            )

            # Create payment record with the calculated total
            payment = EnrollmentPayment.objects.create(
                enrollment     = enrollment,
                payment_method = payment_method,
                status         = 'under_verification' if is_online else 'pending',
                transaction_id = request.data.get('transaction_id', ''),
                amount         = total_fee,
            )
            if 'payment_proof' in request.FILES:
                payment.payment_proof = request.FILES['payment_proof']
                payment.save(update_fields=['payment_proof'])

        method_label = dict(EnrollmentPayment.METHOD_CHOICES).get(payment_method, payment_method)
        _notify_admins(
            f'New Enrollment: {enrollment.full_name}',
            f'{enrollment.application_number} enrolled in "{program.title}" via {method_label}. Status: {enrollment.get_status_display()}.',
            notif_type='enrollment', enrollment=enrollment,
        )
        return Response({
            'application_number': enrollment.application_number,
            'status':             enrollment.status,
            'payment_method':     payment_method,
            'program':            program.title,
            'fee':                str(total_fee),
            'fee_breakdown': {
                'monthly_fee':    monthly_fee,
                'admission_fee':  admission_fee,
                'total':          total_fee,
            },
            'message': (
                f'Enrolled in {program.title}! Payment proof submitted for verification.'
                if is_online else
                f'Enrolled in {program.title}! Please visit the academy to pay Rs. {total_fee}.'
            ),
        }, status=status.HTTP_201_CREATED)


# ── Public: Track application ──────────────────────────────────────────────────

class PublicTrackApplicationView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        app_number = request.query_params.get('app_number', '').strip().upper()
        if not app_number:
            return Response({'error': 'app_number is required'}, status=400)
        try:
            enrollment = EnrollmentApplication.objects.get(application_number=app_number)
        except EnrollmentApplication.DoesNotExist:
            return Response({'error': 'Application not found. Please check your application number.'}, status=404)

        latest_payment = enrollment.payments.first()
        assignment     = enrollment.assignments.filter(is_active=True).first()

        return Response({
            'application_number': enrollment.application_number,
            'full_name':          enrollment.full_name,
            'status':             enrollment.status,
            'status_display':     enrollment.get_status_display(),
            'rejection_reason':   enrollment.rejection_reason,
            'created_at':         enrollment.created_at,
            'latest_payment': {
                'status':       latest_payment.status,
                'method':       latest_payment.payment_method,
                'submitted_at': latest_payment.submitted_at,
                'admin_notes':  latest_payment.admin_notes,
            } if latest_payment else None,
            'assignment': {
                'coach': assignment.coach.full_name,
                'slot':  str(assignment.slot) if assignment.slot else None,
                'days':  assignment.training_days,
                'start': assignment.start_date,
            } if assignment else None,
        })


# ── Admin: Enrollment list & detail ───────────────────────────────────────────

class AdminEnrollmentListView(generics.ListAPIView):
    serializer_class   = EnrollmentListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs            = EnrollmentApplication.objects.all()
        status_filter = self.request.query_params.get('status')
        search        = self.request.query_params.get('search')
        if status_filter:
            qs = qs.filter(status=status_filter)
        if search:
            qs = qs.filter(full_name__icontains=search) | qs.filter(application_number__icontains=search)
        return qs


class AdminEnrollmentDetailView(generics.RetrieveAPIView):
    queryset           = EnrollmentApplication.objects.all()
    serializer_class   = EnrollmentApplicationSerializer
    permission_classes = [IsAuthenticated]


class AdminEnrollmentStatusView(APIView):
    """Manual override of enrollment status by admin."""
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        try:
            enrollment = EnrollmentApplication.objects.get(pk=pk)
        except EnrollmentApplication.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)

        new_status = request.data.get('status')
        notes      = request.data.get('admin_notes', '')
        reason     = request.data.get('rejection_reason', '')

        allowed = dict(EnrollmentApplication.STATUS_CHOICES).keys()
        if new_status not in allowed:
            return Response({'error': 'Invalid status'}, status=400)

        with transaction.atomic():
            enrollment.status           = new_status
            enrollment.admin_notes      = notes
            enrollment.rejection_reason = reason
            enrollment.reviewed_by      = request.user
            enrollment.reviewed_at      = timezone.now()

            if new_status == 'active' and not enrollment.student:
                student = Student.objects.create(
                    full_name     = enrollment.full_name,
                    date_of_birth = enrollment.date_of_birth,
                    gender        = enrollment.gender,
                    parent_name   = enrollment.parent_name,
                    phone         = enrollment.phone,
                    email         = enrollment.email,
                    address       = f"{enrollment.address}, {enrollment.city}",
                    photo         = enrollment.photo,
                    status        = 'active',
                )
                enrollment.student = student

            enrollment.save()

        _notify_admins(
            f'Enrollment Updated: {enrollment.full_name} → {new_status}',
            f'{enrollment.application_number} status changed to {enrollment.get_status_display()}.',
            notif_type='enrollment', enrollment=enrollment,
        )
        return Response(EnrollmentApplicationSerializer(enrollment).data)


# ── Admin: Payment approvals ───────────────────────────────────────────────────

class AdminPaymentListView(generics.ListAPIView):
    serializer_class   = EnrollmentPaymentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = EnrollmentPayment.objects.select_related('enrollment').all()
        s  = self.request.query_params.get('status')
        if s:
            qs = qs.filter(status=s)
        return qs


class AdminPaymentActionView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        try:
            payment = EnrollmentPayment.objects.select_related('enrollment').get(pk=pk)
        except EnrollmentPayment.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)

        action = request.data.get('action')  # 'approve' | 'reject' | 'verify'
        notes  = request.data.get('admin_notes', '')

        with transaction.atomic():
            if action == 'approve':
                payment.status      = 'approved'
                payment.reviewed_by = request.user
                payment.reviewed_at = timezone.now()
                payment.admin_notes = notes
                payment.save()

                enrollment = payment.enrollment
                enrollment.status      = 'active'
                enrollment.reviewed_by = request.user
                enrollment.reviewed_at = timezone.now()

                if not enrollment.student:
                    student = Student.objects.create(
                        full_name     = enrollment.full_name,
                        date_of_birth = enrollment.date_of_birth,
                        gender        = enrollment.gender,
                        parent_name   = enrollment.parent_name,
                        phone         = enrollment.phone,
                        email         = enrollment.email,
                        address       = f"{enrollment.address}, {enrollment.city}",
                        photo         = enrollment.photo,
                        status        = 'active',
                    )
                    enrollment.student = student
                enrollment.save()

                # Auto-generate first FeeInvoice based on billing cycle
                _generate_first_invoice(enrollment)

                _notify_admins(
                    f'Payment Approved: {enrollment.full_name}',
                    f'{enrollment.application_number} payment approved — student is now ACTIVE.',
                    notif_type='payment', enrollment=enrollment,
                )

            elif action == 'reject':
                payment.status      = 'rejected'
                payment.reviewed_by = request.user
                payment.reviewed_at = timezone.now()
                payment.admin_notes = notes
                payment.save()

                enrollment = payment.enrollment
                enrollment.status           = 'rejected'
                enrollment.rejection_reason = notes
                enrollment.save(update_fields=['status', 'rejection_reason'])

                # Restore the reserved seat so another student can enroll
                if enrollment.program_id:
                    AcademyProgram.objects.filter(pk=enrollment.program_id).update(
                        available_seats=F('available_seats') + 1
                    )

                _notify_admins(
                    f'Payment Rejected: {enrollment.full_name}',
                    f'{enrollment.application_number} payment rejected.',
                    notif_type='payment', enrollment=enrollment,
                )

            elif action == 'verify':
                # Move cash payment to under_verification for closer inspection
                payment.status = 'under_verification'
                payment.save(update_fields=['status'])
                payment.enrollment.status = 'under_verification'
                payment.enrollment.save(update_fields=['status'])

            else:
                return Response({'error': 'action must be approve, reject, or verify'}, status=400)

        return Response(EnrollmentPaymentSerializer(payment).data)


# ── Admin: Coach Assignment ────────────────────────────────────────────────────

class AdminCoachAssignmentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        enrollment_id = request.data.get('enrollment_id')
        coach_id      = request.data.get('coach_id')
        slot_id       = request.data.get('slot_id')
        days          = request.data.get('training_days', [])
        start_date    = request.data.get('start_date')
        notes         = request.data.get('notes', '')

        try:
            enrollment = EnrollmentApplication.objects.get(pk=enrollment_id)
        except EnrollmentApplication.DoesNotExist:
            return Response({'error': 'Enrollment not found'}, status=404)

        enrollment.assignments.filter(is_active=True).update(is_active=False)

        assignment = CoachAssignment.objects.create(
            enrollment    = enrollment,
            coach_id      = coach_id,
            slot_id       = slot_id or None,
            training_days = days,
            start_date    = start_date or None,
            notes         = notes,
            assigned_by   = request.user,
            is_active     = True,
        )

        return Response(CoachAssignmentSerializer(assignment).data, status=201)


# ── Admin: Active students pending coach assignment ────────────────────────────

class AdminPendingAssignmentsView(generics.ListAPIView):
    serializer_class   = EnrollmentListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Active students who don't yet have an active coach assignment
        return EnrollmentApplication.objects.filter(
            status='active'
        ).exclude(assignments__is_active=True)


# ── Admin: Stats ───────────────────────────────────────────────────────────────

class AdminEnrollmentStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        apps     = EnrollmentApplication.objects
        payments = EnrollmentPayment.objects
        return Response({
            'total':                       apps.count(),
            'payment_pending':             apps.filter(status='payment_pending').count(),
            'under_verification':          apps.filter(status='under_verification').count(),
            'active':                      apps.filter(status='active').count(),
            'rejected':                    apps.filter(status='rejected').count(),
            'payments_pending':            payments.filter(status='pending').count(),
            'payments_under_verification': payments.filter(status='under_verification').count(),
            'payments_approved':           payments.filter(status='approved').count(),
        })


# ── Coach: Performance notes ───────────────────────────────────────────────────

class CoachPerformanceNoteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ser = PerformanceNoteSerializer(data=request.data)
        if ser.is_valid():
            ser.save()
            return Response(ser.data, status=201)
        return Response(ser.errors, status=400)


# ── Public: Academy info (coaches list) ───────────────────────────────────────

class PublicCoachesView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        from apps.coaches.models import Coach
        coaches = Coach.objects.filter(status='available').values(
            'id', 'full_name', 'specialisation', 'experience', 'photo'
        )
        return Response(list(coaches))


class PublicSlotsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        from apps.slots.models import TimeSlot
        slots = TimeSlot.objects.filter(is_active=True).values(
            'id', 'name', 'start_time', 'end_time', 'days', 'capacity'
        )
        return Response(list(slots))


# ── Fee invoice helpers ────────────────────────────────────────────────────────

def _add_months(d, months):
    month = d.month - 1 + months
    year  = d.year + month // 12
    month = month % 12 + 1
    import calendar
    day = min(d.day, calendar.monthrange(year, month)[1])
    return date(year, month, day)


def _generate_first_invoice(enrollment):
    """Create the first monthly FeeInvoice for a newly activated enrollment."""
    try:
        program = enrollment.program
        if not program:
            return
        today = date.today()
        from datetime import timedelta

        if program.billing_cycle == 'calendar':
            if today.month == 12:
                period_start = date(today.year + 1, 1, 1)
            else:
                period_start = date(today.year, today.month + 1, 1)
        else:
            period_start = _add_months(today, 1)

        period_end = _add_months(period_start, 1) - timedelta(days=1)
        amount     = enrollment.fee_at_enrollment or float(program.monthly_fee or 0)

        FeeInvoice.objects.create(
            enrollment   = enrollment,
            amount       = amount,
            period_start = period_start,
            period_end   = period_end,
            due_date     = period_start,
            status       = 'pending',
        )
    except Exception:
        pass  # Non-fatal — invoice can be created manually


# ── Notification helpers ───────────────────────────────────────────────────────

def _notify_admins(title, message, notif_type='enrollment', enrollment=None):
    admins = User.objects.filter(role__in=('super_admin', 'admin'), is_active=True)
    for admin in admins:
        Notification.objects.create(
            user=admin, enrollment=enrollment,
            type=notif_type, title=title, message=message,
        )


# ── Notification API ───────────────────────────────────────────────────────────

class NotificationListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Notification.objects.filter(user=request.user).order_by('-created_at')[:50]
        data = [{
            'id':            n.id,
            'type':          n.type,
            'title':         n.title,
            'message':       n.message,
            'is_read':       n.is_read,
            'created_at':    n.created_at,
            'enrollment_id': n.enrollment_id,
        } for n in qs]
        unread = Notification.objects.filter(user=request.user, is_read=False).count()
        return Response({'notifications': data, 'unread_count': unread})


class NotificationMarkReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        Notification.objects.filter(pk=pk, user=request.user).update(is_read=True)
        return Response({'ok': True})


class NotificationMarkAllReadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'ok': True})


class NotificationUnreadCountView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        count = Notification.objects.filter(user=request.user, is_read=False).count()
        return Response({'unread_count': count})


class AdminCreateAnnouncementView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        title   = request.data.get('title', '').strip()
        message = request.data.get('message', '').strip()
        if not title or not message:
            return Response({'error': 'title and message are required'}, status=400)
        _notify_admins(title, message, notif_type='general')
        return Response({'detail': 'Announcement sent'})
