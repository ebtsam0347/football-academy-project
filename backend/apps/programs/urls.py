from django.urls import path
from .views import (
    PublicProgramListView,
    AdminProgramListCreateView, AdminProgramDetailView, AdminProgramToggleView,
)

urlpatterns = [
    path('public/',         PublicProgramListView.as_view(),       name='programs-public'),
    path('',                AdminProgramListCreateView.as_view(),   name='programs-list'),
    path('<int:pk>/',       AdminProgramDetailView.as_view(),       name='programs-detail'),
    path('<int:pk>/toggle/', AdminProgramToggleView.as_view(),      name='programs-toggle'),
]
