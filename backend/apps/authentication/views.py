import os
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from apps.users.models import Profile
from .serializers import RegisterSerializer, LoginSerializer
from .services import AuthenticationService
from .services import AuthenticationService

def _onboarding_completed(user):
    profile, _ = Profile.objects.get_or_create(user=user)
    return profile.onboarding_completed

@api_view(["POST"])
@permission_classes([AllowAny])
def register_user(request):
    serializer = RegisterSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )

    AuthenticationService.register_user(
        serializer.validated_data
    )

    return Response(
        {
            "message": "Registration successful."
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def verify_email(request):
    token = request.data.get("token")

    if not token:
        return Response(
            {"error": "Verification token is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        profile = Profile.objects.get(
            verification_token=token
        )

    except Profile.DoesNotExist:
        return Response(
            {"error": "Invalid or expired verification link."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    profile.is_email_verified = True
    profile.verification_token = None
    profile.save()

    return Response(
        {
            "message": "Email verified successfully."
        }
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def login_user(request):
    serializer = LoginSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST,
        )

    data = serializer.validated_data

    try:
        db_user = User.objects.get(email__iexact=data["email"])
    except User.DoesNotExist:
        return Response(
            {"error": "Invalid email or password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    user = authenticate(
        username=db_user.username,
        password=data["password"],
    )

    if user is None:
        return Response(
            {"error": "Invalid username or password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    # Email verification is skipped for now, so login does not
    # check is_email_verified. This check can be added back later.

    refresh = RefreshToken.for_user(user)

    return Response(
        {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
            },
            "onboarding_completed": _onboarding_completed(user),
            "message": "Login successful.",
        }
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def refresh_token(request):
    refresh_value = request.data.get("refresh")

    if not refresh_value:
        return Response(
            {"error": "Refresh token is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        token = RefreshToken(refresh_value)
    except (TokenError, InvalidToken):
        return Response(
            {"error": "Invalid or expired refresh token."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    return Response(
        {"access": str(token.access_token)}
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def google_login(request):
    token = (
        request.data.get("id_token")
        or request.data.get("credential")
        or request.data.get("token")
    )

    if not token:
        return Response(
            {"error": "Google token is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    client_id = os.getenv("GOOGLE_CLIENT_ID")

    if not client_id:
        return Response(
            {"error": "Google sign-in is not configured."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    try:
        id_info = id_token.verify_oauth2_token(
            token, google_requests.Request(), client_id
        )
    except Exception:
        return Response(
            {"error": "Invalid Google token."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    email = id_info.get("email")

    if not email:
        return Response(
            {"error": "Google account has no email address."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        user = User.objects.get(email__iexact=email)
    except User.DoesNotExist:
        base_username = email.split("@")[0]
        username = base_username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}{counter}"
            counter += 1

        full_name = (id_info.get("name") or "").strip()
        name_parts = full_name.split(" ") if full_name else []

        user = User.objects.create(
            username=username,
            email=email,
            first_name=name_parts[0] if name_parts else "",
            last_name=" ".join(name_parts[1:]) if len(name_parts) > 1 else "",
        )
        user.set_unusable_password()
        user.save()

    try:
        profile = user.profile
    except Profile.DoesNotExist:
        profile = Profile.objects.create(user=user)

    if not profile.is_email_verified:
        profile.is_email_verified = True
        profile.verification_token = None
        profile.save()

    refresh = RefreshToken.for_user(user)

    return Response(
        {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
            },
            "onboarding_completed": _onboarding_completed(user),
            "message": "Google login successful.",
        }
    )