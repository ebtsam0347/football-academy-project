from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    LoginView, LogoutView, UserListCreateView, UserDetailView, MeView,
    ProfileView, AvatarUploadView, ChangePasswordView, NotificationPrefsView,
)

urlpatterns = [
    path('login/',    LoginView.as_view(),    name='login'),
    path('refresh/',  TokenRefreshView.as_view(), name='token_refresh'),
    path('logout/',   LogoutView.as_view(),   name='logout'),
    path('me/',       MeView.as_view(),       name='me'),

    # Profile
    path('profile/',          ProfileView.as_view(),         name='profile'),
    path('profile/avatar/',   AvatarUploadView.as_view(),    name='profile-avatar'),
    path('profile/password/', ChangePasswordView.as_view(),  name='change-password'),
    path('profile/notifications/', NotificationPrefsView.as_view(), name='notification-prefs'),

    # User management (super_admin only)
    path('users/',         UserListCreateView.as_view(), name='user-list'),
    path('users/<int:pk>/', UserDetailView.as_view(),   name='user-detail'),
]
