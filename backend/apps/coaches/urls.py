from django.urls import path
from .views import CoachListCreateView, CoachDetailView, SalaryHistoryView, pay_salary, salary_slip_pdf

urlpatterns = [
    path('', CoachListCreateView.as_view(), name='coach-list'),
    path('<int:pk>/', CoachDetailView.as_view(), name='coach-detail'),
    path('<int:pk>/salary/', SalaryHistoryView.as_view(), name='coach-salary'),
    path('<int:pk>/salary/pay/', pay_salary, name='pay-salary'),
    path('<int:pk>/salary/<str:month>/slip/', salary_slip_pdf, name='salary-slip'),
]
