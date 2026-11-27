from django.urls import path

from .views import (
    register_user,
    login_user,
    verify_email,
    refresh_token,
    google_login,
)

urlpatterns = [
    path("register/", register_user, name="register"),
    path("login/", login_user, name="login"),
    path("refresh/", refresh_token, name="refresh"),
    path("verify-email/", verify_email, name="verify-email"),
    path("google/", google_login, name="google-login"),
]
