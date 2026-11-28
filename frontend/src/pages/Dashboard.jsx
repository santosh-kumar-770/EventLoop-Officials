import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import api from "../api/axios";
import { 
  IconCompass, 
  IconCalendar, 
  IconUsers, 
  IconMessageSquare, 
  IconArrowRight 
} from "../components/Icons";
import StatCard from "../components/StatCard";
import PopoutButton from "../components/PopoutButton";
import NavButton from "../components/NavButton";

function Dashboard() {
  const [data, setData] = useState(null);
  const [username, setUsername] = useState(() => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) return "";
      const decoded = jwtDecode(token);
      return decoded.username || "";
    } catch {
      return "";
    }
  });
  const navigate = useNavigate();

  useEffect(() => {
    // 1. Fetch the dashboard data
    api.get("dashboard/").then(res => setData(res.data)).catch(console.error);

    // 2. Only fetch the username from the API if the token had no username
    try {
      const token = localStorage.getItem("access_token");
      if (token) {
        const decoded = jwtDecode(token);
        if (!decoded.username && decoded.user_id) {
          api.get(`users/${decoded.user_id}/`)
            .then(res => setUsername(res.data.username))
            .catch(err => console.error("Failed to fetch username", err));
        }
      }
    } catch (e) {
      console.error("Failed to parse token", e);
    }
  }, []);

  const quickActions = [
    { label: "Discover People", desc: "Find people to meet", to: "/discover", icon: <IconCompass size={18} /> },
    { label: "Browse Events", desc: "Events and meetups", to: "/events", icon: <IconCalendar size={18} /> },
    { label: "My Network", desc: "Your connections list", to: "/network", icon: <IconUsers size={18} /> },
    { label: "Messages", desc: "Direct conversations", to: "/messages", icon: <IconMessageSquare size={18} /> },
  ];

  return (
    <div className="page dashboard-neo">
      {/* Header */}
      <div style={{ marginBottom: "32px" }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: "11px", fontWeight: 500, letterSpacing: "0.08em", color: "var(--muted)", marginBottom: "8px" }}>UNIVOICE</div>
        <h1 style={{ fontSize: "28px", marginBottom: "4px" }}>
          Overview
        </h1>
        <p style={{ color: "var(--muted)", fontSize: "14px" }}>
          Signed in as <span style={{ color: "var(--text)", fontFamily: "var(--font-mono)" }}>@{username || "you"}</span>
        </p>
      </div>

      {/* Stats */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", 
        gap: "12px", 
        marginBottom: "12px" 
      }}>
        <StatCard
          label="Upcoming events"
          value={!data ? "—" : (data.upcoming_events?.length ?? 0)}
          subtext={!data ? "Loading..." : "Scheduled"}
          icon={<IconCalendar size={18} />}
          onClick={() => navigate("/events")}
        />
        <StatCard
          label="Network activity"
          value={!data ? "—" : (data.connections_activity?.length ?? 0)}
          subtext={!data ? "Loading..." : "Recent connections"}
          icon={<IconUsers size={18} />}
          onClick={() => navigate("/network")}
        />
      </div>

      {/* Quick Navigation Cards */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", 
        gap: "12px", 
        marginBottom: "32px" 
      }}>
        {quickActions.map(({ label, desc, to, icon }) => (
          <div
            key={to}
            onClick={() => navigate(to)}
            className="card card-interactive"
            style={{
              padding: "16px 20px",
              cursor: "pointer",
            }}
          >
            <div style={{ 
              display: "flex", 
              alignItems: "center", 
              justifyContent: "space-between", 
              marginBottom: "10px" 
            }}>
              <div style={{ color: "var(--muted)" }}>
                {icon}
              </div>
              <span style={{ color: "var(--muted)" }}>
                <IconArrowRight size={14} />
              </span>
            </div>
            <div style={{ fontWeight: 500, fontSize: "14px", marginBottom: "2px", color: "var(--text)" }}>
              {label}
            </div>
            <div style={{ fontSize: "12px", color: "var(--muted)" }}>
              {desc}
            </div>
          </div>
        ))}
      </div>

      {/* Content Columns: Events & Activity */}
      {!data ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          {[1, 2].map(i => (
            <div key={i} className="card" style={{ height: "260px" }}>
              <div style={{ height: "14px", width: "35%", marginBottom: "20px", background: "var(--surface-muted)", borderRadius: "var(--radius-sm)" }} />
              {[1, 2, 3].map(j => (
                <div key={j} style={{ height: "48px", marginBottom: "10px", background: "var(--surface-muted)", borderRadius: "var(--radius-sm)" }} />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>

          {/* Upcoming Events Column */}
          <div className="card">
            <div style={{ 
              display: "flex", 
              justifyContent: "space-between", 
              alignItems: "center", 
              marginBottom: "16px",
              paddingBottom: "12px",
              borderBottom: "1px solid var(--border)"
            }}>
              <div>
                <h2 style={{ fontSize: "16px", margin: 0 }}>Upcoming Events</h2>
              </div>
              <NavButton direction="right" onClick={() => navigate("/events")}>
                View all
              </NavButton>
            </div>

            {data.upcoming_events?.length === 0 ? (
              <div style={{ textAlign: "center", padding: "36px 0" }}>
                <div style={{ color: "var(--muted)", marginBottom: "8px" }}>
                  <IconCalendar size={24} />
                </div>
                <p style={{ color: "var(--muted)", fontSize: "13px", marginBottom: "16px" }}>
                  No upcoming events scheduled
                </p>
                <PopoutButton
                  variant="secondary"
                  topText="Come on"
                  bottomText="You can join us"
                  onClick={() => navigate("/events")}
                >
                  Browse Events
                </PopoutButton>
              </div>
            ) : (
              (data.upcoming_events || []).map((event) => (
                <div
                  key={event.id}
                  onClick={() => navigate(`/events/${event.id}/lobby`)}
                  style={{
                    padding: "12px 14px", 
                    background: "var(--surface-muted)", 
                    borderRadius: "var(--radius-sm)", 
                    marginBottom: "8px",
                    border: "1px solid var(--border)", 
                    cursor: "pointer", 
                    transition: "border-color 0.15s ease",
                    display: "flex", 
                    justifyContent: "space-between", 
                    alignItems: "center",
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "var(--muted)"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border)"}
                >
                  <div>
                    <div style={{ fontWeight: 500, fontSize: "13px", marginBottom: "4px", color: "var(--text)" }}>
                      {event.title}
                    </div>
                    {event.event_date && (
                      <div style={{ 
                        fontSize: "11px", 
                        color: "var(--muted)", 
                        fontFamily: "var(--font-mono)",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px"
                      }}>
                        <IconCalendar size={12} />
                        {new Date(event.event_date).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </div>
                    )}
                  </div>
                  <span className="badge" style={{ color: "var(--muted)" }}>
                    Lobby
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Activity Column */}
          <div className="card">
            <div style={{ 
              display: "flex", 
              justifyContent: "space-between", 
              alignItems: "center", 
              marginBottom: "16px",
              paddingBottom: "12px",
              borderBottom: "1px solid var(--border)"
            }}>
              <div>
                <h2 style={{ fontSize: "16px", margin: 0 }}>Network Activity</h2>
              </div>
              <NavButton direction="right" onClick={() => navigate("/network")}>
                View all
              </NavButton>
            </div>

            {data.connections_activity?.length === 0 ? (
              <div style={{ textAlign: "center", padding: "36px 0" }}>
                <div style={{ color: "var(--muted)", marginBottom: "8px" }}>
                  <IconUsers size={24} />
                </div>
                <p style={{ color: "var(--muted)", fontSize: "13px", marginBottom: "16px" }}>
                  No recent connections activity
                </p>
                <button 
                  onClick={() => navigate("/discover")} 
                  className="btn btn-secondary" 
                  style={{ fontSize: "13px" }}
                >
                  Discover Connections
                </button>
              </div>
            ) : (
              (data.connections_activity || []).map((item, i) => {
                const other = item.sender || item.receiver;
                return (
                  <div
                    key={i}
                    onClick={() => navigate(`/profile/${other?.id}`)}
                    style={{
                      padding: "10px 14px", 
                      background: "var(--surface-muted)", 
                      borderRadius: "var(--radius-sm)", 
                      marginBottom: "8px",
                      border: "1px solid var(--border)",
                      display: "flex", 
                      alignItems: "center", 
                      gap: "12px", 
                      cursor: "pointer", 
                      transition: "border-color 0.15s ease",
                    }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = "var(--muted)"}
                    onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border)"}
                  >
                    <div style={{ 
                      width: "30px", 
                      height: "30px", 
                      borderRadius: "var(--radius-sm)",
                      background: "var(--surface)",
                      border: "1px solid var(--border)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: "var(--font-mono)",
                      fontSize: "12px",
                      color: "var(--muted)",
                      flexShrink: 0
                    }}>
                      {other?.username?.[0]?.toUpperCase() || "?"}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: "13px", fontWeight: 500, color: "var(--text)" }}>
                        @{other?.username}
                      </span>
                      <span style={{ fontSize: "13px", color: "var(--muted)" }}>
                        {" "}connected with you
                      </span>
                    </div>
                    <div style={{ 
                      width: "6px", 
                      height: "6px", 
                      borderRadius: "50%", 
                      background: "var(--success)",
                      flexShrink: 0 
                    }} />
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;