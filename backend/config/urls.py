from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import TemplateView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('apps.accounts.urls')),
    path('api/students/', include('apps.students.urls')),
    path('api/coaches/', include('apps.coaches.urls')),
    path('api/fees/', include('apps.fees.urls')),
    path('api/slots/', include('apps.slots.urls')),
    path('api/attendance/', include('apps.attendance.urls')),
    path('api/', include('apps.reports.urls')),
    path('api/enrollment/', include('apps.enrollment.urls')),
    path('api/programs/',   include('apps.programs.urls')),
    # Serve React SPA for all other routes
    re_path(r'^(?!api/|admin/|static/|media/).*', TemplateView.as_view(template_name='index.html')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
