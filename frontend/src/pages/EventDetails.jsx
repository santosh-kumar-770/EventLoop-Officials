import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import Button from "../components/Button";
import NavButton from "../components/NavButton";
import {
  IconCalendar,
  IconMapPin,
  IconUsers,
  IconCheck,
  IconMail,
} from "../components/Icons";
import "./EventDetails.css";

function formatDateTime(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatShortDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function calendarLink(event, locationText) {
  if (!event.start_date) return "";
  const toUtc = (d) =>
    new Date(d).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const start = toUtc(event.start_date);
  const end = toUtc(event.end_date || event.start_date);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title || "UniVoice event",
    dates: `${start}/${end}`,
    details: event.tagline || event.description || "",
    location: locationText || "",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function EventDetails() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [totalAttendees, setTotalAttendees] = useState(0);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isHost, setIsHost] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    api.get(`events/${eventId}/attendees/`)
      .then((res) => {
        setEvent(res.data.event || null);
        setAttendees(res.data.attendees || []);
        setTotalAttendees(
          res.data.total_attendees || (res.data.attendees || []).length
        );
        setIsRegistered(!!res.data.is_registered);
        setIsHost(!!res.data.is_host);
      })
      .catch((err) => {
        console.error("Failed to load event", err);
        setError(true);
      })
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading) {
    return (
      <div className="event-page" style={{ textAlign: "center", color: "var(--muted)" }}>
        Loading event...
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="event-page">
        <NavButton direction="left" onClick={() => navigate("/events")}>
          Back to Events
        </NavButton>
        <div className="card" style={{ marginTop: "24px", textAlign: "center" }}>
          <h1 style={{ fontSize: "20px", marginBottom: "8px" }}>Event not found</h1>
          <p style={{ color: "var(--muted)", fontSize: "14px", margin: 0 }}>
            This event could not be loaded. Please go back and try again.
          </p>
        </div>
      </div>
    );
  }

  const detailId = event.id || eventId;
  const locationData = event.location_data || {};
  const eligibility = event.eligibility || {};
  const organizerInfo = eligibility.organizer || {};
  const formatLabel =
    locationData.type === "online"
      ? "Online"
      : locationData.type === "hybrid"
        ? "Hybrid"
        : "Offline";
  const venueText = [locationData.venue, locationData.city]
    .filter(Boolean)
    .join(", ");
  const locationText =
    formatLabel === "Online" ? "Online event" : venueText || event.location || "";
  const timezone = locationData.timezone || "Asia/Kolkata";
  const fee = Number(eligibility.registration_fee || 0);
  const isFree = !fee || Number.isNaN(fee);
  const priceLabel = isFree ? "Free" : `₹${fee}`;
  const maxParticipants = Number(eligibility.max_participants || 0) || null;
  const seatsLeft = maxParticipants
    ? Math.max(maxParticipants - totalAttendees, 0)
    : null;

  const now = new Date();
  const startDate = event.start_date ? new Date(event.start_date) : null;
  const endDate = event.end_date ? new Date(event.end_date) : null;
  const opensDate = event.registration_opens
    ? new Date(event.registration_opens)
    : null;
  const closesDate = event.registration_closes
    ? new Date(event.registration_closes)
    : null;
  const hasEnded = endDate ? endDate < now : startDate ? startDate < now : false;
  const notOpenYet = opensDate ? opensDate > now : false;
  const registrationClosed = closesDate ? closesDate < now : false;
  const isFull =
    !!maxParticipants && totalAttendees >= maxParticipants && !isRegistered && !isHost;

  const schedule = (event.schedule || []).filter((s) => s.time || s.activity);
  const speakers = (event.speakers || []).filter((s) => s.name || s.designation);
  const prizes = (event.prizes || []).filter((p) => p.rank || p.reward);
  const resources = (event.resources || []).filter(
    (r) => r.url && /^https?:\/\//i.test(r.url)
  );
  const knownAttendees = attendees.filter(
    (a) => a.connection && a.connection.status === "accepted"
  );

  const whoChips = [
    eligibility.target_audience
      ? `For: ${eligibility.target_audience}`
      : "",
    eligibility.team_size_min || eligibility.team_size_max
      ? `Team size: ${eligibility.team_size_min || "?"}–${eligibility.team_size_max || "?"}`
      : "",
    eligibility.language ? `Language: ${eligibility.language}` : "",
    eligibility.min_age ? `Minimum age: ${eligibility.min_age}` : "",
    eligibility.certificates ? "Certificates provided" : "",
    maxParticipants ? `Maximum ${maxParticipants} participants` : "",
  ].filter(Boolean);

  const handleRegister = async () => {
    setActionError("");
    setActionLoading(true);
    try {
      await api.post(`registrations/register/${detailId}/`);
      setIsRegistered(true);
      setTotalAttendees((n) => n + 1);
    } catch (err) {
      console.error("Failed to register", err);
      setActionError(
        err.response?.data?.error ||
          "Could not register. Please try again."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    setActionError("");
    setActionLoading(true);
    try {
      await api.delete(`registrations/cancel/${detailId}/`);
      setIsRegistered(false);
      setTotalAttendees((n) => Math.max(n - 1, 0));
    } catch (err) {
      console.error("Failed to cancel registration", err);
      setActionError(
        err.response?.data?.error ||
          "Could not cancel registration. Please try again."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const shareEvent = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: event.title,
          text: event.tagline || event.title,
          url: window.location.href,
        });
        return;
      } catch {
        // User closed the share sheet; fall through to copy link.
      }
    }
    copyLink();
  };

  const primaryButton = (fullWidth) => {
    if (isHost) {
      return (
        <Button
          variant="secondary"
          fullWidth={fullWidth}
          onClick={() => navigate(`/events/${detailId}/lobby`)}
        >
          You are hosting · Open lobby
        </Button>
      );
    }
    if (isRegistered) {
      return (
        <Button
          variant="primary"
          fullWidth={fullWidth}
          onClick={() => navigate(`/events/${detailId}/lobby`)}
        >
          <IconCheck size={16} /> Registered · Open lobby
        </Button>
      );
    }
    if (hasEnded) {
      return (
        <Button variant="secondary" fullWidth={fullWidth} disabled>
          Event ended
        </Button>
      );
    }
    if (notOpenYet) {
      return (
        <Button variant="secondary" fullWidth={fullWidth} disabled>
          Registration opens {formatShortDate(event.registration_opens)}
        </Button>
      );
    }
    if (registrationClosed) {
      return (
        <Button variant="secondary" fullWidth={fullWidth} disabled>
          Registration closed
        </Button>
      );
    }
    if (isFull) {
      return (
        <Button variant="secondary" fullWidth={fullWidth} disabled>
          Event full
        </Button>
      );
    }
    return (
      <Button
        variant="primary"
        fullWidth={fullWidth}
        loading={actionLoading}
        disabled={actionLoading}
        onClick={handleRegister}
      >
        {isFree ? "Register free" : `Register · ${priceLabel}`}
      </Button>
    );
  };

  const hostName = organizerInfo.org_name || event.organizer_username || "";
  const contactEmail = organizerInfo.contact_email || "";
  const supportEmail = organizerInfo.support_email || "";
  const reportEmail = supportEmail || contactEmail;
  const mapsUrl = venueText
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venueText)}`
    : "";
  const calUrl = calendarLink(event, locationText);

  return (
    <div className="event-page">
      <NavButton direction="left" onClick={() => navigate("/events")}>
        Back to Events
      </NavButton>

      <div className="event-page-grid">
        <div className="event-page-top">
          {event.cover_image_url ? (
            <img
              className="event-cover"
              src={event.cover_image_url}
              alt={`${event.title} cover`}
            />
          ) : (
            <div className="event-cover-placeholder">
              <div className="event-cover-category">{event.category || "Event"}</div>
              <div className="event-cover-title">{event.title}</div>
            </div>
          )}

          <div className="card">
            <div className="event-chip-row">
              {event.category && <span className="badge">{event.category}</span>}
              <span className="badge">{formatLabel}</span>
              <span className="badge">{priceLabel}</span>
              {!event.is_public && <span className="badge">Private</span>}
            </div>

            <h1 className="event-title">{event.title}</h1>
            {event.tagline && <p className="event-tagline">{event.tagline}</p>}

            {event.start_date && (
              <div className="event-meta-row">
                <span className="event-meta-icon"><IconCalendar size={16} /></span>
                <span>
                  {formatDateTime(event.start_date)}
                  {event.end_date && event.end_date !== event.start_date
                    ? ` – ${formatDateTime(event.end_date)}`
                    : ""}
                  <div className="event-meta-sub">Event time: {timezone}</div>
                </span>
              </div>
            )}

            {locationText && (
              <div className="event-meta-row">
                <span className="event-meta-icon"><IconMapPin size={16} /></span>
                <span>
                  {locationText}
                  {locationData.type !== "offline" && locationData.link && (
                    <div className="event-meta-sub">
                      {isRegistered || isHost ? (
                        <a href={locationData.link} target="_blank" rel="noreferrer">
                          Join online meeting
                        </a>
                      ) : (
                        "Meeting link is shared after registration"
                      )}
                    </div>
                  )}
                </span>
              </div>
            )}

            <div className="event-meta-row">
              <span className="event-meta-icon"><IconUsers size={16} /></span>
              <span>
                {totalAttendees} attending
                {knownAttendees.length > 0
                  ? ` · ${knownAttendees.length} people you know`
                  : ""}
              </span>
            </div>

            <div className="event-actions-row">
              {calUrl && (
                <a className="btn btn-secondary" href={calUrl} target="_blank" rel="noreferrer">
                  Add to calendar
                </a>
              )}
              <Button variant="secondary" onClick={copyLink}>
                {copied ? "Link copied" : "Copy link"}
              </Button>
              <Button variant="ghost" onClick={shareEvent}>
                Share
              </Button>
            </div>
          </div>
        </div>

        <div className="event-page-rail">
          <div className="card event-registration-card">
            <div className="event-price-row">
              <span className="event-price">{priceLabel}</span>
              {event.registration_closes && !registrationClosed && (
                <span className="event-meta-sub">
                  Closes {formatShortDate(event.registration_closes)}
                </span>
              )}
            </div>
            <div className="event-registration-note">
              {totalAttendees} registered
              {seatsLeft !== null && !isFull ? ` · ${seatsLeft} seats left` : ""}
              {isFull ? " · No seats left" : ""}
              {!isFree
                ? " · UniVoice does not collect payment yet. Pay only as the host instructs."
                : ""}
            </div>
            {primaryButton(true)}
            {isRegistered && !isHost && (
              <div style={{ marginTop: "10px", textAlign: "center" }}>
                <Button variant="ghost" loading={actionLoading} onClick={handleCancel}>
                  Cancel registration
                </Button>
              </div>
            )}
            {actionError && <div className="event-error-box">{actionError}</div>}
          </div>

          <div className="card event-section">
            <h2>Hosted by</h2>
            <div className="event-person-name">{hostName || "UniVoice host"}</div>
            {event.organizer_username && (
              <div className="event-person-sub">@{event.organizer_username}</div>
            )}
            <div className="event-actions-row">
              {contactEmail && (
                <a className="btn btn-secondary" href={`mailto:${contactEmail}`}>
                  <IconMail size={15} /> Contact host
                </a>
              )}
              {reportEmail && (
                <a
                  className="btn btn-ghost"
                  href={`mailto:${reportEmail}?subject=${encodeURIComponent(`Report event: ${event.title}`)}`}
                >
                  Report event
                </a>
              )}
            </div>
            <p style={{ marginTop: "12px" }}>
              Only pay a fee that is shown on this page. Report anyone
              asking for extra payment.
            </p>
          </div>

          <div className="card event-section">
            <h2>Travel buddies</h2>
            {isRegistered || isHost ? (
              <>
                <p>
                  Find registered attendees traveling from near you.
                  Your exact pincode and home address are never shown.
                </p>
                <div className="event-actions-row">
                  <Button
                    variant="secondary"
                    onClick={() => navigate(`/events/${detailId}/lobby`)}
                  >
                    Find travel buddies in lobby
                  </Button>
                </div>
              </>
            ) : (
              <p>
                Traveling from another city? Register to find travel
                buddies from near your home who are attending this event.
              </p>
            )}
          </div>

          <div className="card event-section">
            <h2>Attendees</h2>
            <p>
              {totalAttendees} attending
              {knownAttendees.length > 0
                ? ` · ${knownAttendees.length} people you know`
                : ""}
            </p>
            {isRegistered || isHost ? (
              <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>
                {attendees.slice(0, 8).map((a) => (
                  <div key={a.id} className="event-person-card">
                    <div className="event-person-name">@{a.username}</div>
                    {a.connection && a.connection.status === "accepted" && (
                      <div className="event-person-sub">Connected with you</div>
                    )}
                  </div>
                ))}
                {attendees.length > 8 && (
                  <div className="event-meta-sub">
                    +{attendees.length - 8} more in the lobby
                  </div>
                )}
              </div>
            ) : (
              <p style={{ marginTop: "8px" }}>
                Attendee names are shown after you register.
              </p>
            )}
          </div>
        </div>

        <div className="event-page-rest">
          {event.description && (
            <div className="card event-section">
              <h2>About this event</h2>
              <p>{event.description}</p>
            </div>
          )}

          {(whoChips.length > 0 || eligibility.skills || eligibility.what_to_bring) && (
            <div className="card event-section">
              <h2>Who can join</h2>
              {whoChips.length > 0 && (
                <div className="event-chip-row">
                  {whoChips.map((chip) => (
                    <span key={chip} className="badge">{chip}</span>
                  ))}
                </div>
              )}
              {eligibility.skills && (
                <p style={{ marginTop: "12px" }}>
                  Skills / prerequisites: {eligibility.skills}
                </p>
              )}
              {eligibility.what_to_bring && (
                <p style={{ marginTop: "8px" }}>
                  What to bring: {eligibility.what_to_bring}
                </p>
              )}
            </div>
          )}

          {schedule.length > 0 && (
            <div className="card event-section">
              <h2>Schedule</h2>
              {schedule.map((item, i) => (
                <div key={i} className="event-schedule-row">
                  <span className="event-schedule-time">{item.time}</span>
                  <span>{item.activity}</span>
                </div>
              ))}
            </div>
          )}

          {speakers.length > 0 && (
            <div className="card event-section">
              <h2>Speakers & mentors</h2>
              <div className="event-people-grid">
                {speakers.map((s, i) => (
                  <div key={i} className="event-person-card">
                    <div className="event-person-name">{s.name}</div>
                    {s.designation && (
                      <div className="event-person-sub">{s.designation}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {prizes.length > 0 && (
            <div className="card event-section">
              <h2>Prizes</h2>
              {prizes.map((p, i) => (
                <div key={i} className="event-schedule-row">
                  <span className="event-schedule-time">{p.rank}</span>
                  <span>{p.reward}</span>
                </div>
              ))}
            </div>
          )}

          {venueText && formatLabel !== "Online" && (
            <div className="card event-section">
              <h2>Venue</h2>
              <p>{venueText}</p>
              {mapsUrl && (
                <div className="event-actions-row">
                  <a className="btn btn-secondary" href={mapsUrl} target="_blank" rel="noreferrer">
                    Get directions
                  </a>
                </div>
              )}
            </div>
          )}

          {resources.length > 0 && (
            <div className="card event-section">
              <h2>Links & resources</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {resources.map((r, i) => (
                  <a key={i} href={r.url} target="_blank" rel="noreferrer">
                    {r.label || r.url}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="event-sticky-bar">
        <div className="event-sticky-inner">
          <div style={{ minWidth: 0 }}>
            <div className="event-sticky-title">{event.title}</div>
            <div className="event-sticky-sub">
              {formatShortDate(event.start_date)}
              {event.start_date ? " · " : ""}
              {priceLabel}
            </div>
          </div>
          <div style={{ flexShrink: 0 }}>{primaryButton(false)}</div>
        </div>
      </div>
    </div>
  );
}

export default EventDetails;