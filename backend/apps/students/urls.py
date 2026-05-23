from django.urls import path
from .views import StudentListCreateView, StudentDetailView, student_id_card

urlpatterns = [
    path('', StudentListCreateView.as_view(), name='student-list'),
    path('<int:pk>/', StudentDetailView.as_view(), name='student-detail'),
    path('<int:pk>/idcard/', student_id_card, name='student-idcard'),
]
