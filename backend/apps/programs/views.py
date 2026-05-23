from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import AcademyProgram
from .serializers import AcademyProgramSerializer, AcademyProgramPublicSerializer


class PublicProgramListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class   = AcademyProgramPublicSerializer

    def get_queryset(self):
        return AcademyProgram.objects.filter(is_visible=True, is_active=True)


class AdminProgramListCreateView(generics.ListCreateAPIView):
    queryset           = AcademyProgram.objects.all()
    serializer_class   = AcademyProgramSerializer
    permission_classes = [IsAuthenticated]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def perform_create(self, serializer):
        instance = serializer.save()
        coaches = self.request.data.getlist('coaches', [])
        if coaches:
            instance.coaches.set(coaches)


class AdminProgramDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = AcademyProgram.objects.all()
    serializer_class   = AcademyProgramSerializer
    permission_classes = [IsAuthenticated]
    parser_classes     = [MultiPartParser, FormParser, JSONParser]

    def perform_update(self, serializer):
        instance = serializer.save()
        if 'coaches' in self.request.data:
            coaches = self.request.data.getlist('coaches', [])
            instance.coaches.set(coaches)


class AdminProgramToggleView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        try:
            program = AcademyProgram.objects.get(pk=pk)
        except AcademyProgram.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)
        field = request.data.get('field', 'is_visible')
        if field not in ('is_visible', 'is_active'):
            return Response({'error': 'Invalid field'}, status=400)
        setattr(program, field, not getattr(program, field))
        program.save(update_fields=[field])
        return Response(AcademyProgramSerializer(program).data)
