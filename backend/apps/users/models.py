from django.contrib.auth.models import User
from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver


class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')

    # --- New-user setup details (onboarding) ---
    # Collected on the "Tell us about yourself" page after a new
    # user signs up / logs in for the first time, then shown on
    # the profile page.
    full_name = models.CharField(max_length=120, blank=True, default="")
    city = models.CharField(max_length=100, blank=True, default="")
    # Living pincode, used only for travel-buddy matching.
    # This is private: it is never shown on the profile page or
    # sent to other users.
    pincode = models.CharField(max_length=6, blank=True, default="")

    OCCUPATION_CHOICES = (
        ('student', 'Student'),
        ('working', 'Working professional'),
        ('founder', 'Founder'),
        ('freelancer', 'Freelancer'),
        ('other', 'Other'),
    )
    occupation_type = models.CharField(
        max_length=20, choices=OCCUPATION_CHOICES, blank=True, default=""
    )
    # College name for students, company name for working users.
    organization = models.CharField(max_length=200, blank=True, default="")
    # e.g. "B.Tech CSE", "Product Designer", "Founder"
    headline = models.CharField(max_length=120, blank=True, default="")
    # Comma-separated, e.g. "travel_buddies, networking, co_founder"
    looking_for = models.TextField(blank=True, default="")

    # Privacy switches from the setup page.
    allow_travel_buddy = models.BooleanField(default=True)
    show_city = models.BooleanField(default=True)

    # False until the setup page is completed once. Login sends
    # users with False to the setup page instead of the dashboard.
    onboarding_completed = models.BooleanField(default=False)

    # --- Existing profile fields ---
    bio = models.TextField(blank=True, null=True)
    college = models.CharField(max_length=200, blank=True, null=True)
    major = models.CharField(max_length=100, blank=True, null=True)
    year = models.CharField(max_length=10, blank=True, null=True)
    skills = models.TextField(blank=True, null=True)
    interests = models.TextField(blank=True, null=True)
    linkedin = models.URLField(blank=True, null=True)
    twitter = models.URLField(blank=True, null=True)

    profile_picture = models.ImageField(upload_to='profiles/', blank=True, null=True)
    backdrop = models.ImageField(upload_to='backdrops/', blank=True, null=True)

    ROLE_CHOICES = (
        ('standard', 'Standard User'),
        ('host', 'Verified Host'),
        ('admin', 'Admin'),
    )
    # Added default='standard' directly here so SQLite never throws NOT NULL constraints
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='standard')
    is_email_verified = models.BooleanField(default=False)
    verification_token = models.CharField(max_length=255, blank=True, null=True)

    def __str__(self):
        return f"{self.user.username}'s Profile"


@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        Profile.objects.get_or_create(user=instance)