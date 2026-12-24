from django.contrib import admin
from django.urls import include, path

# On Vercel the API service only receives /api/... and /admin/... (see vercel.json);
# the landing page and the web app are served by their own services.
urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("api.urls")),
]
