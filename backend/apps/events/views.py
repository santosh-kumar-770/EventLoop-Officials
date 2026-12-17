from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Q
from django.shortcuts import get_object_or_404

from apps.connections.models import Connection
from apps.registrations.models import EventRegistration
from .models import Event
from .serializers import EventSerializer


def _location_label(location_data):
    """Turn the stored location_data dict into the short text the
    frontend already shows, e.g. a venue name or a meeting link."""
    if not isinstance(location_data, dict):
        return ""
    return location_data.get("venue") or location_data.get("link") or ""


# --------------------------------
# List All Events
# --------------------------------

@api_view(['GET'])
@permission_classes([AllowAny])
def list_events(request):
    try:
        page = int(request.GET.get("page", 1))
        limit = int(request.GET.get("limit", 10))
    except (TypeError, ValueError):
        page, limit = 1, 10
    if page < 1:
        page = 1
    if limit < 1:
        limit = 10
    start = (page - 1) * limit
    end = start + limit
    events = Event.objects.select_related("organizer").all()[start:end]
    serializer = EventSerializer(events, many=True)
    # The serializer does not include these, but Events.jsx /
    # Dashboard.jsx already read them, so add them here instead of
    # changing the model or the serializer.
    data = []
    for event, item in zip(events, serializer.data):
        item = dict(item)
        item["organizer_username"] = event.organizer.username if event.organizer else ""
        item["event_date"] = event.start_date
        item["location"] = _location_label(event.location_data)
        data.append(item)
    return Response(data)


# --------------------------------
# Create Event
# --------------------------------

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_event(request):
    # V1 decision (2026-12-02): any logged-in user can host an event.
    # Do NOT check request.user.role here: User has no "role"
    # attribute (role lives on Profile, default "standard"), so that
    # check crashed with an AttributeError before anything was saved.
    # Host/admin settings will be revisited after V1.
    data = request.data.copy() if hasattr(request.data, "copy") else dict(request.data)
    # Empty date strings ("") are not valid datetimes. The model
    # allows these fields to be empty, so turn "" into None instead
    # of letting the serializer reject the whole submit.
    for field in ("start_date", "end_date", "registration_opens", "registration_closes"):
        if data.get(field) == "":
            data[field] = None

    serializer = EventSerializer(data=data)
    if serializer.is_valid():
        serializer.save(organizer=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# --------------------------------
# Register for Event
# --------------------------------

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def register_event(request):
    event_id = request.data.get("event")
    if not event_id:
        return Response({"error": "Event ID required"}, status=status.HTTP_400_BAD_REQUEST)

    event = get_object_or_404(Event, id=event_id)

    if EventRegistration.objects.filter(user=request.user, event=event).exists():
        return Response({"message": "Already registered for this event"}, status=status.HTTP_400_BAD_REQUEST)

    EventRegistration.objects.create(user=request.user, event=event)
    return Response({"message": "Registered successfully"}, status=status.HTTP_201_CREATED)


# --------------------------------
# Event Attendees (Pre-event Lobby)
# --------------------------------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def event_attendees(request, event_id):
    event = get_object_or_404(Event, id=event_id)
    registrations = EventRegistration.objects.filter(event_id=event_id).select_related('user')

    # Build connection map for current user
    all_connections = Connection.objects.filter(
        Q(sender=request.user) | Q(receiver=request.user)
    )
    connection_map = {}
    for conn in all_connections:
        other = conn.receiver if conn.sender == request.user else conn.sender
        connection_map[other.id] = {
            "status": conn.status,
            "connection_id": conn.id,
            "i_sent": conn.sender == request.user
        }

    attendees = []
    for reg in registrations:
        user = reg.user

        if user == request.user:
            conn_info = {"status": "self"}
        elif user.id in connection_map:
            conn_info = connection_map[user.id]
        else:
            conn_info = {"status": "none"}

        profile = {}
        try:
            p = user.profile
            profile = {
                "bio": p.bio or "",
                "college": p.college or "",
                "skills": p.skills or "",
            }
        except Exception:
            pass

        attendees.append({
            "id": user.id,
            "username": user.username,
            "profile": profile,
            "connection": conn_info,
        })

    return Response({
        "event": {
            "id": event.id,
            "title": event.title,
            "tagline": event.tagline,
            "description": event.description,
            "category": event.category,
            "cover_image_url": event.cover_image_url or "",
            "start_date": event.start_date,
            "end_date": event.end_date,
            "registration_opens": event.registration_opens,
            "registration_closes": event.registration_closes,
            # "event_date" and "location" are kept only so the existing
            # frontend keeps working. The model no longer has
            # event_date / location / capacity fields (removed in
            # migration 0002), so reading them here used to crash.
            "event_date": event.start_date,
            "location_data": event.location_data or {},
            "location": _location_label(event.location_data),
            # Full sections for the event details page. These were
            # already saved by the host form, but this response did
            # not send them, so the page could not show them.
            "schedule": event.schedule or [],
            "speakers": event.speakers or [],
            "prizes": event.prizes or [],
            "resources": event.resources or [],
            "eligibility": event.eligibility or {},
            "custom_registration_form": event.custom_registration_form or [],
            "is_public": event.is_public,
            "organizer_username": event.organizer.username if event.organizer else "",
            "created_at": event.created_at,
        },
        "total_attendees": len(attendees),
        "attendees": attendees,
        # Lets the event page show the correct button straight away:
        # Register, Registered, or "You are hosting this event".
        "is_registered": any(a["id"] == request.user.id for a in attendees),
        "is_host": event.organizer_id == request.user.id,
    })


# --------------------------------
# Recommended Events
# --------------------------------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def recommended_events(request):
    user = request.user
    connections = Connection.objects.filter(status="accepted").filter(
        Q(sender=user) | Q(receiver=user)
    )
    connection_ids = []
    for conn in connections:
        if conn.sender == user:
            connection_ids.append(conn.receiver.id)
        else:
            connection_ids.append(conn.sender.id)

    registrations = EventRegistration.objects.filter(user_id__in=connection_ids)
    events = []
    for reg in registrations:
        event = reg.event
        events.append({
            "event_id": event.id,
            "title": event.title,
            "connection": reg.user.username
        })
    return Response(events)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def event_lobby_data(request, event_id):
    event = get_object_or_404(Event, id=event_id)
    # Get all users registered for this event
    registrations = EventRegistration.objects.filter(event=event)
    attendees = [
        {"id": reg.user.id, "username": reg.user.username}
        for reg in registrations
    ]

    return Response({
        "event": {
            "title": event.title,
            "description": event.description,
            # The model has start_date, not event_date (removed in
            # migration 0002). Keep "date" so old callers keep working.
            "date": event.start_date,
            "start_date": event.start_date,
            "location_data": event.location_data or {},
            "location": _location_label(event.location_data),
        },
        "attendees": attendees
    })