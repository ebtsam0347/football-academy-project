from datetime import date
import numpy as np
from django.db.models import Count, Q
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin, IsCoach
from apps.students.models import Student
from apps.coaches.models import Coach
from .models import StudentAttendance, CoachAttendance
from .serializers import (StudentAttendanceSerializer, CoachAttendanceSerializer,
                          ManualAttendanceSerializer)


# ── Fee helpers ───────────────────────────────────────────────────────────────

def _fee_paid_ids(student_ids, month_date):
    """
    Return set of student PKs that have a paid fee for the given month.
    Single query against Payment + MonthlySubscription — safe for bulk use.
    """
    if not student_ids:
        return set()
    try:
        from apps.fees.models import Payment, MonthlySubscription

        paid_via_payment = set(
            Payment.objects.filter(
                student_id__in=student_ids,
                month__year=month_date.year,
                month__month=month_date.month,
                status='paid',
            ).values_list('student_id', flat=True)
        )

        paid_via_sub = set(
            MonthlySubscription.objects.filter(
                enrollment__student_id__in=student_ids,
                month__year=month_date.year,
                month__month=month_date.month,
                status='paid',
            ).values_list('enrollment__student_id', flat=True)
        )

        return paid_via_payment | paid_via_sub
    except Exception:
        return set(student_ids)   # can't check → don't block anyone


def _student_fee_paid(student, month_date):
    return student.pk in _fee_paid_ids([student.pk], month_date)


# ── Face Scan ─────────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsCoach])
def face_scan_attendance(request):
    try:
        import face_recognition
    except ImportError:
        return Response({'error': 'face_recognition library not installed'}, status=500)

    image_file = request.FILES.get('image')
    if not image_file:
        return Response({'error': 'No image provided'}, status=400)

    try:
        img_array = face_recognition.load_image_file(image_file)
        encodings = face_recognition.face_encodings(img_array)
    except Exception as e:
        return Response({'error': f'Could not process image: {str(e)}'}, status=400)

    if not encodings:
        return Response({'error': 'No face detected in the image'}, status=400)

    unknown_encoding = encodings[0]
    today = date.today()

    students = Student.objects.exclude(
        Q(face_encoding__isnull=True) | Q(face_encoding=b'')
    ).filter(status='active')

    for student in students:
        try:
            known = np.frombuffer(bytes(student.face_encoding), dtype=np.float64)
            match = face_recognition.compare_faces([known], unknown_encoding, tolerance=0.5)
            if not match[0]:
                continue

            fee_paid = _student_fee_paid(student, today)

            if fee_paid:
                attendance, created = StudentAttendance.objects.get_or_create(
                    student=student, date=today,
                    defaults={'status': 'present', 'marked_by': 'face_scan', 'fee_enforced': False}
                )
            else:
                # Respect manual override (admin marked present/late today)
                existing = StudentAttendance.objects.filter(student=student, date=today).first()
                if existing and existing.marked_by == 'manual' and existing.status in ('present', 'late'):
                    attendance, created = existing, False
                else:
                    attendance, created = StudentAttendance.objects.update_or_create(
                        student=student, date=today,
                        defaults={
                            'status':       'absent',
                            'marked_by':    'fee_rule',
                            'fee_enforced': True,
                            'notes':        f'Fee not paid for {today.strftime("%B %Y")}',
                        }
                    )

            return Response({
                'matched':        True,
                'type':           'student',
                'name':           student.full_name,
                'student_id':     student.student_id,
                'status':         attendance.status,
                'already_marked': not created,
                'fee_paid':       fee_paid,
                'fee_enforced':   attendance.fee_enforced,
            })
        except Exception:
            continue

    # Check coaches
    coaches = Coach.objects.exclude(
        Q(face_encoding__isnull=True) | Q(face_encoding=b'')
    )
    for coach in coaches:
        try:
            known = np.frombuffer(bytes(coach.face_encoding), dtype=np.float64)
            match = face_recognition.compare_faces([known], unknown_encoding, tolerance=0.5)
            if match[0]:
                attendance, created = CoachAttendance.objects.get_or_create(
                    coach=coach, date=today,
                    defaults={'status': 'present', 'marked_by': 'face_scan'}
                )
                return Response({
                    'matched':        True,
                    'type':           'coach',
                    'name':           coach.full_name,
                    'status':         attendance.status,
                    'already_marked': not created,
                })
        except Exception:
            continue

    return Response({'error': 'Face not recognized'}, status=404)


# ── Manual Attendance ─────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAdmin])
def manual_attendance(request):
    serializer = ManualAttendanceSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=400)

    data        = serializer.validated_data
    person_type = data['person_type']
    person_id   = data['person_id']
    att_date    = data['date']
    att_status  = data['status']
    notes       = data.get('notes', '')

    if person_type == 'student':
        try:
            student = Student.objects.get(pk=person_id)
        except Student.DoesNotExist:
            return Response({'error': 'Student not found'}, status=404)

        fee_paid = _student_fee_paid(student, att_date)

        att, created = StudentAttendance.objects.update_or_create(
            student=student, date=att_date,
            defaults={
                'status':       att_status,
                'marked_by':    'manual',
                'fee_enforced': False,   # manual always overrides fee rule
                'notes':        notes,
            }
        )
        resp = StudentAttendanceSerializer(att).data
        resp['fee_paid']    = fee_paid
        resp['fee_warning'] = (not fee_paid) and att_status in ('present', 'late')
        return Response(resp, status=201 if created else 200)

    else:
        try:
            coach = Coach.objects.get(pk=person_id)
        except Coach.DoesNotExist:
            return Response({'error': 'Coach not found'}, status=404)
        att, created = CoachAttendance.objects.update_or_create(
            coach=coach, date=att_date,
            defaults={'status': att_status, 'marked_by': 'manual'}
        )
        return Response(CoachAttendanceSerializer(att).data, status=201 if created else 200)


# ── Auto-mark Fee Absents ─────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAdmin])
def mark_fee_absents(request):
    """
    Mark every active student whose current-month fee is unpaid as absent.
    Skips students already manually marked present/late today.
    """
    today        = date.today()
    all_students = Student.objects.filter(status='active')
    all_ids      = list(all_students.values_list('pk', flat=True))
    paid_ids     = _fee_paid_ids(all_ids, today)

    marked   = []
    skipped  = []

    for student in all_students:
        if student.pk in paid_ids:
            continue

        existing = StudentAttendance.objects.filter(student=student, date=today).first()
        if existing and existing.marked_by == 'manual' and existing.status in ('present', 'late'):
            skipped.append({'id': student.student_id, 'name': student.full_name})
            continue

        StudentAttendance.objects.update_or_create(
            student=student, date=today,
            defaults={
                'status':       'absent',
                'marked_by':    'fee_rule',
                'fee_enforced': True,
                'notes':        f'Fee not paid for {today.strftime("%B %Y")}',
            }
        )
        marked.append({'id': student.student_id, 'name': student.full_name})

    return Response({
        'month':             today.strftime('%B %Y'),
        'marked_absent':     len(marked),
        'skipped':           len(skipped),
        'students_marked':   marked,
        'students_skipped':  skipped,
    }, status=201)


# ── Students Today ────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsCoach])
def students_today(request):
    today       = date.today()
    marked_qs   = StudentAttendance.objects.filter(date=today).select_related('student')
    all_active  = Student.objects.filter(status='active')
    marked_ids  = set(marked_qs.values_list('student_id', flat=True))
    unmarked_qs = all_active.exclude(id__in=marked_ids)

    all_pks  = list(all_active.values_list('pk', flat=True))
    paid_ids = _fee_paid_ids(all_pks, today)

    marked_data = []
    for att in marked_qs:
        d = StudentAttendanceSerializer(att, context={'request': request}).data
        d['fee_paid'] = att.student.pk in paid_ids
        marked_data.append(d)

    from apps.students.serializers import StudentListSerializer
    unmarked_data = []
    for student in unmarked_qs:
        d = StudentListSerializer(student, context={'request': request}).data
        d['fee_paid'] = student.pk in paid_ids
        unmarked_data.append(d)

    return Response({
        'date':           today.isoformat(),
        'marked':         marked_data,
        'unmarked':       unmarked_data,
        'unmarked_count': unmarked_qs.count(),
        'present':        marked_qs.filter(status='present').count(),
        'absent':         marked_qs.filter(status='absent').count(),
        'late':           marked_qs.filter(status='late').count(),
        'fee_absent':     marked_qs.filter(fee_enforced=True).count(),
        'total_active':   all_active.count(),
    })


# ── Coaches Today ─────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsCoach])
def coaches_today(request):
    today  = date.today()
    marked = CoachAttendance.objects.filter(date=today).select_related('coach')
    return Response({
        'date':    today.isoformat(),
        'marked':  CoachAttendanceSerializer(marked, many=True, context={'request': request}).data,
        'present': marked.filter(status='present').count(),
        'absent':  marked.filter(status='absent').count(),
    })


# ── Monthly Report ────────────────────────────────────────────────────────────

@api_view(['GET'])
@permission_classes([IsAdmin])
def monthly_report(request):
    month_str = request.query_params.get('month', '')
    try:
        from datetime import datetime
        month = datetime.strptime(month_str, '%Y-%m').date() if month_str else date.today().replace(day=1)
    except ValueError:
        month = date.today().replace(day=1)

    student_att = StudentAttendance.objects.filter(
        date__year=month.year, date__month=month.month
    ).select_related('student')
    coach_att = CoachAttendance.objects.filter(
        date__year=month.year, date__month=month.month
    ).select_related('coach')

    return Response({
        'month':    month.strftime('%B %Y'),
        'students': StudentAttendanceSerializer(student_att, many=True, context={'request': request}).data,
        'coaches':  CoachAttendanceSerializer(coach_att, many=True, context={'request': request}).data,
        'student_summary': {
            'present':      student_att.filter(status='present').count(),
            'absent':       student_att.filter(status='absent').count(),
            'late':         student_att.filter(status='late').count(),
            'fee_enforced': student_att.filter(fee_enforced=True).count(),
        },
        'coach_summary': {
            'present': coach_att.filter(status='present').count(),
            'absent':  coach_att.filter(status='absent').count(),
        },
    })


# ── Register Face ─────────────────────────────────────────────────────────────

@api_view(['POST'])
@permission_classes([IsAdmin])
def register_face(request):
    try:
        import face_recognition
    except ImportError:
        return Response({'error': 'face_recognition library not installed'}, status=500)

    image_file  = request.FILES.get('image')
    person_type = request.data.get('type', 'student')
    person_id   = request.data.get('id')

    if not image_file or not person_id:
        return Response({'error': 'image and id are required'}, status=400)

    try:
        img_array = face_recognition.load_image_file(image_file)
        encodings = face_recognition.face_encodings(img_array)
    except Exception as e:
        return Response({'error': f'Could not process image: {str(e)}'}, status=400)

    if not encodings:
        return Response({'error': 'No face detected'}, status=400)

    encoding_bytes = encodings[0].tobytes()

    if person_type == 'student':
        try:
            person = Student.objects.get(pk=person_id)
        except Student.DoesNotExist:
            return Response({'error': 'Student not found'}, status=404)
    else:
        try:
            person = Coach.objects.get(pk=person_id)
        except Coach.DoesNotExist:
            return Response({'error': 'Coach not found'}, status=404)

    person.face_encoding = encoding_bytes
    person.save(update_fields=['face_encoding'])
    return Response({'detail': f'Face registered for {person.full_name}'})
