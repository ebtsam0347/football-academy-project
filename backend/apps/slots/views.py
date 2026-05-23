from datetime import date
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin
from apps.coaches.models import Coach
from apps.students.models import Student
from .models import TimeSlot, CoachSlot, StudentSlot
from .serializers import (TimeSlotSerializer, TimeSlotListSerializer,
                          CoachSlotSerializer, StudentSlotSerializer)


class SlotListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAdmin]

    def get_queryset(self):
        qs = TimeSlot.objects.select_related('coach', 'program').prefetch_related('student_slots__student', 'coach_assignments__coach').all()
        program_id = self.request.query_params.get('program')
        if program_id == 'unlinked':
            qs = qs.filter(program__isnull=True)
        elif program_id:
            qs = qs.filter(program_id=program_id)
        return qs

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return TimeSlotListSerializer
        return TimeSlotSerializer


class SlotDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = TimeSlot.objects.select_related('coach').prefetch_related('student_slots__student').all()
    serializer_class = TimeSlotSerializer
    permission_classes = [IsAdmin]


@api_view(['POST'])
@permission_classes([IsAdmin])
def assign_coach(request, pk):
    try:
        slot = TimeSlot.objects.get(pk=pk)
    except TimeSlot.DoesNotExist:
        return Response({'error': 'Slot not found'}, status=404)

    coach_id = request.data.get('coach_id')
    try:
        coach = Coach.objects.get(pk=coach_id)
    except Coach.DoesNotExist:
        return Response({'error': 'Coach not found'}, status=404)

    coach_slot, created = CoachSlot.objects.get_or_create(
        coach=coach, slot=slot,
        defaults={'assigned_date': date.today()}
    )
    if not created:
        return Response({'error': 'Coach already assigned to this slot'}, status=400)
    return Response(CoachSlotSerializer(coach_slot).data, status=201)


@api_view(['POST'])
@permission_classes([IsAdmin])
def assign_student(request, pk):
    try:
        slot = TimeSlot.objects.get(pk=pk)
    except TimeSlot.DoesNotExist:
        return Response({'error': 'Slot not found'}, status=404)

    if slot.available_spots <= 0:
        return Response({'error': 'Slot is at full capacity'}, status=400)

    student_id = request.data.get('student_id')
    try:
        student = Student.objects.get(pk=student_id)
    except Student.DoesNotExist:
        return Response({'error': 'Student not found'}, status=404)

    student_slot, created = StudentSlot.objects.get_or_create(student=student, slot=slot)
    if not created:
        return Response({'error': 'Student already assigned to this slot'}, status=400)
    return Response(StudentSlotSerializer(student_slot).data, status=201)


@api_view(['DELETE'])
@permission_classes([IsAdmin])
def remove_student_from_slot(request, pk, student_id):
    try:
        StudentSlot.objects.get(slot_id=pk, student_id=student_id).delete()
        return Response({'detail': 'Student removed'}, status=204)
    except StudentSlot.DoesNotExist:
        return Response({'error': 'Assignment not found'}, status=404)


@api_view(['GET'])
@permission_classes([IsAdmin])
def schedule_view(request):
    slots = TimeSlot.objects.prefetch_related(
        'coach_assignments__coach', 'student_slots__student'
    ).filter(is_active=True).order_by('start_time')
    data = TimeSlotSerializer(slots, many=True).data
    return Response({'schedule': data, 'total_slots': len(data)})
