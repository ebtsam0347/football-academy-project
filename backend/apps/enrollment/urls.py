from django.urls import path
from .views import (
    PublicEnrollmentCreateView, PublicTrackApplicationView, PublicPaymentInfoView,
    PublicCalculateFeeView, PublicCoachesView, PublicSlotsView,
    AdminEnrollmentListView, AdminEnrollmentDetailView, AdminEnrollmentStatusView,
    AdminPaymentListView, AdminPaymentActionView,
    AdminCoachAssignmentView, AdminPendingAssignmentsView, AdminEnrollmentStatsView,
    CoachPerformanceNoteView,
    NotificationListView, NotificationMarkReadView, NotificationMarkAllReadView,
    NotificationUnreadCountView, AdminCreateAnnouncementView,
)

urlpatterns = [
    # Public
    path('apply/',         PublicEnrollmentCreateView.as_view(), name='enrollment-apply'),
    path('calculate-fee/', PublicCalculateFeeView.as_view(),     name='enrollment-calculate-fee'),
    path('track/',         PublicTrackApplicationView.as_view(), name='enrollment-track'),
    path('payment-info/',  PublicPaymentInfoView.as_view(),      name='enrollment-payment-info'),
    path('coaches/',       PublicCoachesView.as_view(),          name='public-coaches'),
    path('slots/',         PublicSlotsView.as_view(),            name='public-slots'),

    # Admin — enrollments
    path('admin/list/',               AdminEnrollmentListView.as_view(),     name='admin-enrollment-list'),
    path('admin/stats/',              AdminEnrollmentStatsView.as_view(),    name='admin-enrollment-stats'),
    path('admin/pending-assignment/', AdminPendingAssignmentsView.as_view(), name='admin-pending-assignment'),
    path('admin/<int:pk>/',           AdminEnrollmentDetailView.as_view(),   name='admin-enrollment-detail'),
    path('admin/<int:pk>/status/',    AdminEnrollmentStatusView.as_view(),   name='admin-enrollment-status'),

    # Admin — payments
    path('admin/payments/',          AdminPaymentListView.as_view(),   name='admin-payment-list'),
    path('admin/payments/<int:pk>/', AdminPaymentActionView.as_view(), name='admin-payment-action'),

    # Admin — coach assignment
    path('admin/assign/', AdminCoachAssignmentView.as_view(), name='admin-coach-assign'),

    # Coach
    path('coach/notes/', CoachPerformanceNoteView.as_view(), name='coach-performance-note'),

    # Notifications
    path('notifications/',               NotificationListView.as_view(),        name='notifications-list'),
    path('notifications/count/',         NotificationUnreadCountView.as_view(), name='notifications-count'),
    path('notifications/read-all/',      NotificationMarkAllReadView.as_view(), name='notifications-read-all'),
    path('notifications/<int:pk>/read/', NotificationMarkReadView.as_view(),    name='notifications-read'),
    path('notifications/announce/',      AdminCreateAnnouncementView.as_view(), name='notifications-announce'),
]
