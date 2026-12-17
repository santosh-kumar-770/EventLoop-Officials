from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.db.models import F, Q
from django.utils import timezone
from django.contrib.auth.models import AnonymousUser
from apps.events.models import Event
from apps.connections.models import Connection
from apps.registrations.models import EventRegistration

@api_view(['GET'])
def dashboard(request):

    user = request.user

    upcoming_events = []
    connections_activity = []

    # only run this logic if user is authenticated
    if not isinstance(user, AnonymousUser):

        # Upcoming events for THIS user only: events they host, plus
        # events they registered for. Before this, the code used
        # Event.objects.all()[:5], so every person saw the same
        # first 5 events on their Dashboard as "Scheduled", even
        # if they had never registered for them.
        now = timezone.now()
        events = (
            Event.objects.filter(
                Q(organizer=user) | Q(eventregistration__user=user)
            )
            .filter(
                Q(start_date__isnull=True)
                | Q(end_date__gte=now)
                | Q(start_date__gte=now)
            )
            .distinct()
            .order_by(F("start_date").asc(nulls_last=True), "id")[:5]
        )

        upcoming_events = [
            {
                "id": e.id,
                "title": e.title,
                "event_date": e.start_date,
                "is_host": e.organizer_id == user.id,
            }
            for e in events
        ]

        connections = Connection.objects.filter(
            status="accepted"
        ).filter(
            Q(sender=user) | Q(receiver=user)
        )

        connections_activity = [
            {
                "id": c.id,
                # Fix: Send these as objects so React can read them correctly
                "sender": {"id": c.sender.id, "username": c.sender.username},
                "receiver": {"id": c.receiver.id, "username": c.receiver.username}
            }
            for c in connections
        ]

    return Response({
        "upcoming_events": upcoming_events,
        "connections_activity": connections_activity
    })