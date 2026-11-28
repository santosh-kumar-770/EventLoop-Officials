import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import api from "../api/axios";
import { IconBell, IconLogOut, IconUser } from "./Icons";
import ThemeToggle from "./ThemeToggle";

// Notification Bell Sub-component
function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    api.get("notifications/")
      .then(res => setNotifications(res.data))
      .catch(err => console.error("Failed to load notifications", err));
  }, []);

  const handleNotificationClick = async (id, targetUrl) => {
    try {
      await api.post(`notifications/${id}/read/`);
      setNotifications((prev) => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      if (targetUrl) {
        window.location.assign(targetUrl);
      }
    } catch (err) {
      console.error("Failed to mark notification read", err);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        style={{ 
          background: "var(--surface-muted)", 
          border: "1px solid var(--border)", 
          padding: "8px 10px", 
          borderRadius: "var(--radius-sm)", 
          cursor: "pointer", 
          color: unreadCount > 0 ? "var(--text)" : "var(--muted)",
          display: "flex", 
          alignItems: "center", 
          position: "relative" 
        }}
        aria-label="Notifications"
      >
        <IconBell size={16} />
        {unreadCount > 0 && (
          <span style={{ 
            position: "absolute", 
            top: "5px", 
            right: "5px", 
            width: "6px", 
            height: "6px", 
            background: "var(--primary)", 
            borderRadius: "50%" 
          }} />
        )}
      </button>

      {isOpen && (
        <div style={{ 
          position: "absolute", 
          right: 0, 
          marginTop: "8px", 
          width: "320px", 
          background: "var(--surface)", 
          border: "1px solid var(--border)", 
          boxShadow: "var(--shadow-md)", 
          borderRadius: "var(--radius)", 
          padding: "16px", 
          zIndex: 1000, 
          maxHeight: "400px", 
          overflowY: "auto" 
        }}>
          <div style={{ 
            display: "flex", 
            justifyContent: "space-between", 
            alignItems: "center", 
            marginBottom: "12px", 
            paddingBottom: "8px", 
            borderBottom: "1px solid var(--border)" 
          }}>
            <h4 style={{ margin: 0, fontSize: "14px", fontFamily: "var(--font-serif)", color: "var(--text)" }}>
              Notifications
            </h4>
            {unreadCount > 0 && (
              <span className="badge" style={{ color: "var(--primary)" }}>
                {unreadCount} unread
              </span>
            )}
          </div>

          {notifications.length === 0 ? (
            <p style={{ fontSize: "13px", color: "var(--muted)", textAlign: "center", margin: "24px 0" }}>
              No notifications yet.
            </p>
          ) : (
            notifications.map(n => (
              <div 
                key={n.id} 
                onClick={() => handleNotificationClick(n.id, n.target_url)}
                style={{ 
                  padding: "10px 12px", 
                  marginBottom: "6px", 
                  borderRadius: "var(--radius-sm)", 
                  fontSize: "13px", 
                  cursor: "pointer", 
                  background: n.is_read ? "transparent" : "var(--surface-muted)",
                  color: n.is_read ? "var(--muted)" : "var(--text)",
                  border: "1px solid",
                  borderColor: n.is_read ? "transparent" : "var(--border)"
                }}
              >
                <div>{n.verb}</div>
                <div style={{ fontSize: "11px", color: "var(--muted)", marginTop: "4px", fontFamily: "var(--font-mono)" }}>
                  {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  let myId = null;
  try {
    const token = localStorage.getItem("access_token");
    if (token) {
      myId = jwtDecode(token).user_id;
    }
  } catch (err) {
    console.error("Failed to decode token", err);
  }

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    navigate("/login");
  };

  const navLinks = [
    { name: "Dashboard", path: "/" },
    { name: "Discover", path: "/discover" },
    { name: "Events", path: "/events" },
    { name: "Network", path: "/network" },
    { name: "Messages", path: "/messages" },
  ];

  return (
    <nav style={{
      background: "var(--surface)",
      borderBottom: "1px solid var(--border)",
      height: "56px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 24px",
      position: "sticky",
      top: 0,
      zIndex: 100
    }}>
      {/* Brand */}
      <Link to="/" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <div style={{
          width: "24px",
          height: "24px",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-sm)",
          background: "var(--surface-muted)",
          color: "var(--text)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "var(--font-serif)",
          fontSize: "14px",
          fontWeight: 600
        }}>
          U
        </div>
        <span style={{ 
          fontFamily: "var(--font-serif)", 
          fontSize: "17px", 
          fontWeight: 500, 
          color: "var(--text)", 
          letterSpacing: "-0.01em" 
        }}>
          UniVoice
        </span>
      </Link>

      {/* Navigation Links */}
      <div style={{ display: "flex", alignItems: "center", gap: "24px", height: "100%" }}>
        {navLinks.map((link) => {
          const isActive = location.pathname === link.path;
          return (
            <Link 
              key={link.name} 
              to={link.path} 
              style={{
                fontSize: "13px",
                fontWeight: isActive ? 500 : 400,
                color: isActive ? "var(--text)" : "var(--muted)",
                display: "flex",
                alignItems: "center",
                height: "100%",
                position: "relative",
                padding: "0 4px"
              }}
            >
              {link.name}
              {isActive && (
                <div style={{
                  position: "absolute", 
                  bottom: "-1px", 
                  left: 0, 
                  right: 0,
                  height: "2px", 
                  background: "var(--primary)"
                }} />
              )}
            </Link>
          );
        })}
      </div>

      {/* Actions */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <ThemeToggle />
        <NotificationBell />

        {myId && (
          <button 
            onClick={() => navigate(`/profile/${myId}`)} 
            className="btn btn-secondary" 
            style={{ height: "32px", padding: "0 12px", fontSize: "13px" }}
          >
            <IconUser size={14} />
            Profile
          </button>
        )}

        <button 
          onClick={handleLogout} 
          className="btn btn-ghost" 
          style={{ height: "32px", padding: "0 10px", fontSize: "13px" }}
          title="Log Out"
        >
          <IconLogOut size={14} />
        </button>
      </div>
    </nav>
  );
}

export default Navbar;