from django.urls import path
from .views import (SlotListCreateView, SlotDetailView, assign_coach,
                    assign_student, remove_student_from_slot, schedule_view)

urlpatterns = [
    path('', SlotListCreateView.as_view(), name='slot-list'),
    path('<int:pk>/', SlotDetailView.as_view(), name='slot-detail'),
    path('<int:pk>/assign-coach/', assign_coach, name='assign-coach'),
    path('<int:pk>/assign-student/', assign_student, name='assign-student'),
    path('<int:pk>/remove-student/<int:student_id>/', remove_student_from_slot, name='remove-student'),
    path('schedule/', schedule_view, name='schedule'),
]
