from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [

    # Admin
    path("admin/", admin.site.urls),

    # Authentication
    path("api/auth/", include("apps.authentication.urls")),

    # Application APIs
    path("api/events/", include("apps.events.urls")),
    path("api/registrations/", include("apps.registrations.urls")),
    path("api/connections/", include("apps.connections.urls")),
    path("api/users/", include("apps.users.urls")),
    path("api/dashboard/", include("apps.dashboard.urls")),
    path("api/messaging/", include("apps.messaging.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)