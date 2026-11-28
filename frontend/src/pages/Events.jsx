import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { 
  IconCalendar, 
  IconMapPin, 
  IconUser, 
  IconPlus, 
  IconArrowRight 
} from "../components/Icons";

function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("events/")
      .then(res => {
        setEvents(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load events", err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="page">
      {/* Header Section */}
      <div style={{ 
        marginBottom: "32px", 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "flex-end",
        borderBottom: "1px solid var(--border)",
        paddingBottom: "20px"
      }}>
        <div>
          <div className="section-meta">CALENDAR & DIRECTORY</div>
          <h1 style={{ fontSize: "28px", margin: "0 0 6px 0" }}>
            Campus Events
          </h1>
          <p style={{ color: "var(--muted)", fontSize: "14px", margin: 0 }}>
            Academic lectures, seminars, and student gatherings.
          </p>
        </div>
        <button 
          onClick={() => navigate("/events/create")} 
          className="btn btn-primary"
        >
          <IconPlus size={14} />
          Host an Event
        </button>
      </div>

      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "16px" }}>
          {[1, 2, 3].map(i => (
            <div key={i} className="card" style={{ height: "220px" }}>
              <div className="skeleton" style={{ height: "18px", width: "60%", marginBottom: "16px" }} />
              <div className="skeleton" style={{ height: "14px", width: "40%", marginBottom: "10px" }} />
              <div className="skeleton" style={{ height: "14px", width: "50%", marginBottom: "20px" }} />
              <div className="skeleton" style={{ height: "40px", width: "100%" }} />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "48px 24px" }}>
          <div style={{ color: "var(--muted)", marginBottom: "12px" }}>
            <IconCalendar size={32} />
          </div>
          <h3 style={{ fontSize: "17px", marginBottom: "6px" }}>No events scheduled</h3>
          <p style={{ color: "var(--muted)", fontSize: "13px", marginBottom: "20px", maxWidth: "400px", margin: "0 auto 20px" }}>
            There are currently no upcoming events listed for your campus. Be the first to organize a gathering.
          </p>
          <button 
            onClick={() => navigate("/events/create")} 
            className="btn btn-secondary"
          >
            Create First Event
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "16px" }}>
          {events.map((event) => {
            const dateObj = event.event_date ? new Date(event.event_date) : null;
            return (
              <div 
                key={event.id} 
                className="card"
                style={{
                  display: "flex", 
                  flexDirection: "column",
                  cursor: "pointer",
                  transition: "border-color 0.15s ease",
                  padding: "20px"
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = "var(--muted)"}
                onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border)"}
                onClick={() => navigate(`/events/${event.id}`)}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
                  <h2 style={{ fontSize: "17px", margin: 0, color: "var(--text)" }}>
                    {event.title}
                  </h2>
                  {dateObj && (
                    <span className="badge" style={{ color: "var(--secondary)" }}>
                      {dateObj.toLocaleDateString([], { month: "short", day: "numeric" })}
                    </span>
                  )}
                </div>

                <div style={{ 
                  fontSize: "12px", 
                  color: "var(--muted)", 
                  marginBottom: "16px", 
                  display: "flex", 
                  flexDirection: "column", 
                  gap: "6px" 
                }}>
                  {dateObj && (
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <IconCalendar size={13} />
                      <span>{dateObj.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  )}
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <IconMapPin size={13} />
                    <span>{event.location || "Location to be announced"}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <IconUser size={13} />
                    <span>Organized by @{event.organizer_username || "Campus Host"}</span>
                  </div>
                </div>

                {event.description && (
                  <p style={{ 
                    fontSize: "13px", 
                    color: "var(--muted)", 
                    marginBottom: "20px", 
                    flexGrow: 1, 
                    display: "-webkit-box", 
                    WebkitLineClamp: 3, 
                    WebkitBoxOrient: "vertical", 
                    overflow: "hidden",
                    lineHeight: 1.5
                  }}>
                    {event.description}
                  </p>
                )}

                <div style={{ 
                  display: "flex", 
                  justifyContent: "space-between", 
                  alignItems: "center", 
                  paddingTop: "12px", 
                  borderTop: "1px solid var(--border)",
                  marginTop: "auto"
                }}>
                  <span style={{ fontSize: "12px", color: "var(--muted)" }}>
                    Networking lobby open
                  </span>
                  <span style={{ fontSize: "12px", fontWeight: 500, color: "var(--text)", display: "flex", alignItems: "center", gap: "4px" }}>
                    Enter Lobby <IconArrowRight size={12} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Events;