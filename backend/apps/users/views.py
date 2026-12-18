from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from django.db.models import Q
from rest_framework import status
from apps.connections.models import Connection
from apps.registrations.models import EventRegistration
from apps.users.models import Profile
from apps.authentication.serializers import RegisterSerializer
from apps.authentication.services import AuthenticationService


def serialize_profile(request, user):
    """Profile data for the profile page.

    Public fields go to everyone. Private fields (pincode,
    privacy switches, onboarding status) are included only when
    the user is looking at their own profile, so a pincode is
    never sent to another user.
    """
    try:
        p = user.profile
    except Exception:
        return {}

    data = {
        "full_name": p.full_name or "",
        "city": (p.city or "") if p.show_city else "",
        "occupation_type": p.occupation_type or "",
        "organization": p.organization or "",
        "headline": p.headline or "",
        "looking_for": p.looking_for or "",
        "bio": p.bio or "",
        "college": p.college or "",
        "major": p.major or "",
        "year": p.year or "",
        "skills": p.skills or "",
        "interests": p.interests or "",
        "linkedin": p.linkedin or "",
        "twitter": p.twitter or "",
        # Safely generate the full URL for React
        "profile_picture": request.build_absolute_uri(p.profile_picture.url) if p.profile_picture and hasattr(p.profile_picture, 'url') else None,
        "backdrop": request.build_absolute_uri(p.backdrop.url) if p.backdrop and hasattr(p.backdrop, 'url') else None,
    }

    if request.user.is_authenticated and request.user.id == user.id:
        data.update({
            "city": p.city or "",
            "pincode": p.pincode or "",
            "allow_travel_buddy": p.allow_travel_buddy,
            "show_city": p.show_city,
            "onboarding_completed": p.onboarding_completed,
        })

    return data


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_profile(request):
    """The logged-in user's own details.

    The setup page uses this to prefill the form and to know
    whether onboarding is already done.
    """
    profile, _ = Profile.objects.get_or_create(user=request.user)
    return Response({
        "id": request.user.id,
        "username": request.user.username,
        "email": request.user.email,
        "onboarding_completed": profile.onboarding_completed,
        "profile": serialize_profile(request, request.user),
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def search_users(request):
    query = request.GET.get("q", "")
    # Find users whose username or major matches the search
    users = User.objects.filter(
        Q(username__icontains=query) |
        Q(profile__major__icontains=query) |
        Q(profile__full_name__icontains=query) |
        Q(profile__headline__icontains=query) |
        Q(profile__organization__icontains=query)
    ).exclude(id=request.user.id)[:20] # Don't show yourself

    results = []
    for u in users:
        results.append({
            "id": u.id,
            "username": u.username,
            "full_name": u.profile.full_name or "",
            "headline": u.profile.headline or "",
            "organization": u.profile.organization or "",
            "city": (u.profile.city or "") if u.profile.show_city else "",
            "major": u.profile.major,
            "college": u.profile.college,
            "profile_picture": request.build_absolute_uri(u.profile.profile_picture.url) if u.profile.profile_picture else None
        })
    return Response(results)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def user_profile(request, user_id):
    user = get_object_or_404(User, id=user_id)

    connections = Connection.objects.filter(status="accepted").filter(
        Q(sender=user) | Q(receiver=user)
    )
    connections_count = connections.count()

    my_connections = Connection.objects.filter(status="accepted").filter(
        Q(sender=request.user) | Q(receiver=request.user)
    )
    my_ids = []
    for conn in my_connections:
        if conn.sender == request.user:
            my_ids.append(conn.receiver.id)
        else:
            my_ids.append(conn.sender.id)

    mutual = []
    for conn in connections:
        other = conn.receiver if conn.sender == user else conn.sender
        if other.id in my_ids:
            mutual.append({"id": other.id, "username": other.username})

    registrations = EventRegistration.objects.filter(user=user)
    events = [{"id": reg.event.id, "title": reg.event.title} for reg in registrations]

    # Connection status between viewer and this user
    conn_status = "none"
    if user == request.user:
        conn_status = "self"
    else:
        existing = Connection.objects.filter(
            Q(sender=request.user, receiver=user) |
            Q(sender=user, receiver=request.user)
        ).first()
        if existing:
            conn_status = existing.status

    return Response({
        "id": user.id,
        "username": user.username,
        # Passed 'request' into the serializer here
        "profile": serialize_profile(request, user),
        "connections_count": connections_count,
        "mutual_connections": mutual,
        "events_attending": events,
        "connection_status": conn_status,
    })


def _to_bool(value):
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in ("true", "1", "yes", "on")


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_profile(request):
    profile, _ = Profile.objects.get_or_create(user=request.user)

    # 1. Update standard text fields
    fields = [
        'full_name', 'city', 'pincode', 'occupation_type',
        'organization', 'headline', 'looking_for',
        'bio', 'college', 'major', 'year', 'skills',
        'interests', 'linkedin', 'twitter',
    ]
    for field in fields:
        if field in request.data:
            value = request.data[field]
            setattr(profile, field, value.strip() if isinstance(value, str) else value)

    # Pincode is used for travel-buddy matching, so keep it clean:
    # either empty or exactly 6 digits.
    if profile.pincode and not (len(profile.pincode) == 6 and profile.pincode.isdigit()):
        return Response(
            {"error": "Pincode must be exactly 6 digits."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    valid_occupations = {choice[0] for choice in Profile.OCCUPATION_CHOICES}
    if profile.occupation_type and profile.occupation_type not in valid_occupations:
        return Response(
            {"error": "Please choose who you are from the list."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 2. Privacy switches (sent as true/false text from the form)
    if 'allow_travel_buddy' in request.data:
        profile.allow_travel_buddy = _to_bool(request.data['allow_travel_buddy'])
    if 'show_city' in request.data:
        profile.show_city = _to_bool(request.data['show_city'])

    # 3. Handle Image Removals FIRST
    if request.data.get('remove_profile_picture') == 'true':
        if profile.profile_picture:
            profile.profile_picture.delete(save=False) # Actually deletes the file from /media/

    if request.data.get('remove_backdrop') == 'true':
        if profile.backdrop:
            profile.backdrop.delete(save=False)

    # 4. Handle NEW uploaded files
    if 'profile_picture' in request.FILES:
        profile.profile_picture = request.FILES['profile_picture']
    if 'backdrop' in request.FILES:
        profile.backdrop = request.FILES['backdrop']

    # 5. Onboarding is complete once every required detail is in.
    # The server decides this, not the frontend, so nobody can
    # skip setup by editing the page.
    required = [
        profile.full_name, profile.city, profile.pincode,
        profile.occupation_type, profile.organization,
        profile.headline, profile.interests, profile.looking_for,
    ]
    if all(str(value or "").strip() for value in required):
        profile.onboarding_completed = True

    profile.save()

    # Passed 'request' into the serializer here too
    return Response({
        "message": "Profile updated",
        "onboarding_completed": profile.onboarding_completed,
        "profile": serialize_profile(request, request.user),
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    serializer = RegisterSerializer(data=request.data)
    if not serializer.is_valid():
        errors = []
        for field_errors in serializer.errors.values():
            errors.extend(field_errors)
        message = str(errors[0]) if errors else "Registration failed"
        return Response({"error": message}, status=status.HTTP_400_BAD_REQUEST)
    AuthenticationService.register_user(serializer.validated_data)
    return Response({"message": "Account created successfully."}, status=status.HTTP_201_CREATED)