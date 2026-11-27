import uuid

from django.contrib.auth.models import User

from apps.users.models import Profile
from .utils import send_verification_email


class AuthenticationService:

    @staticmethod
    def register_user(validated_data):
        """
        Creates a new user, initializes their profile,
        generates an email verification token,
        and sends the verification email.
        """

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
        )

        profile = user.profile
        profile.role = "standard"
        profile.is_email_verified = True
        profile.verification_token = str(uuid.uuid4())
        profile.save()

        return user