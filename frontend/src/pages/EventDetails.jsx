import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import RegisterButton from "../components/RegisterButton";
import NavButton from "../components/NavButton";
import { IconCalendar, IconMapPin, IconUser } from "../components/Icons";

function EventDetails() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [totalAttendees, setTotalAttendees] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    api.get(`events/${eventId}/attendees/`)
      .then(res => {
        setEvent(res.data.event || null);
        setTotalAttendees(res.data.total_attendees || (res.data.attendees || []).length);
      })
      .catch(err => {
        console.error("Failed to load event", err);
        setError(true);
      })
      .finally(() => setLoading(false));
  }, [eventId]);

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  if (loading) {
    return (
      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "60px 32px", textAlign: "center", color: "var(--muted)" }}>
        Loading event...
      </div>
    );
  }

  if (error || !event) {
    return (
      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "40px 32px" }}>
        <NavButton direction="left" onClick={() => navigate("/events")}>
          Back to Events
        </NavButton>
        <div className="card" style={{ padding: "28px", marginTop: "24px", textAlign: "center" }}>
          <h1 style={{ fontSize: "20px", marginBottom: "8px" }}>Event not found</h1>
          <p style={{ color: "var(--muted)", fontSize: "14px", margin: 0 }}>
            This event could not be loaded. Please go back and try again.
          </p>
        </div>
      </div>
    );
  }

  const eventDate = event.event_date || event.start_date;
  const location = event.location;
  const organizer = event.organizer_username || event.org_name;
  const detailId = event.id || eventId;

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", padding: "40px 32px" }}>
      <div style={{ marginBottom: "24px" }}>
        <NavButton direction="left" onClick={() => navigate("/events")}>
          Back to Events
        </NavButton>
      </div>

      <div className="card" style={{ padding: "28px" }}>
        {event.category && (
          <div style={{ marginBottom: "12px" }}>
            <span className="badge" style={{ color: "var(--secondary)" }}>{event.category}</span>
          </div>
        )}

        <h1 style={{ fontSize: "26px", fontWeight: 800, marginBottom: "10px" }}>{event.title}</h1>

        {event.tagline && (
          <p style={{ color: "var(--muted)", fontSize: "15px", marginBottom: "10px" }}>{event.tagline}</p>
        )}

        {event.description && (
          <p style={{ color: "var(--muted)", fontSize: "14px", lineHeight: "1.6", marginBottom: "16px" }}>{event.description}</p>
        )}

        <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", marginBottom: "24px" }}>
          {eventDate && (
            <div style={{ fontSize: "13px", color: "var(--muted)", display: "flex", alignItems: "center", gap: "8px" }}>
              <IconCalendar size={13} />
              <span>{formatDate(eventDate)}</span>
            </div>
          )}
          {event.end_date && event.end_date !== eventDate && (
            <div style={{ fontSize: "13px", color: "var(--muted)" }}>
              Ends: {formatDate(event.end_date)}
            </div>
          )}
          {location && (
            <div style={{ fontSize: "13px", color: "var(--muted)", display: "flex", alignItems: "center", gap: "8px" }}>
              <IconMapPin size={13} />
              <span>{location}</span>
            </div>
          )}
          <div style={{ fontSize: "13px", color: "var(--muted)", display: "flex", alignItems: "center", gap: "8px" }}>
            <IconUser size={13} />
            <span>{totalAttendees} attending</span>
          </div>
          {organizer && (
            <div style={{ fontSize: "13px", color: "var(--muted)" }}>
              Organized by @{organizer}
            </div>
          )}
        </div>

        {(event.target_audience || event.max_participants) && (
          <p style={{ fontSize: "13px", color: "var(--muted)", marginBottom: "24px" }}>
            {event.target_audience ? `For: ${event.target_audience}` : ""}
            {event.target_audience && event.max_participants ? "  •  " : ""}
            {event.max_participants ? `Max participants: ${event.max_participants}` : ""}
          </p>
        )}

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
          <RegisterButton eventId={detailId} />
          <NavButton direction="right" onClick={() => navigate(`/events/${detailId}/lobby`)}>
            Enter Lobby
          </NavButton>
        </div>
      </div>
    </div>
  );
}

export default EventDetails;