import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { IconUsers, IconMessageSquare, IconCheck } from "../components/Icons";

function Network() {
  const [connections, setConnections] = useState([]);
  const [requests, setRequests] = useState([]);
  const navigate = useNavigate();

  const fetchData = async () => {
    try {
      const connRes = await api.get("connections/my/");
      setConnections(connRes.data);

      const reqRes = await api.get("connections/requests/"); 
      setRequests(reqRes.data);
    } catch (err) {
      console.error("Error fetching network data:", err);
    }
  };

  useEffect(() => {
    api.get("connections/my/")
      .then(res => setConnections(res.data))
      .catch(err => console.error("Error fetching network data:", err));
    api.get("connections/requests/")
      .then(res => setRequests(res.data))
      .catch(err => console.error("Error fetching network data:", err));
  }, []);

  const handleAction = async (id, action) => {
    try {
      await api.post(`connections/handle/${id}/`, { action });
      fetchData();
    } catch (err) {
      console.error("Error handling connection:", err);
    }
  };

  return (
    <div className="page" style={{ maxWidth: "800px" }}>
      <div style={{ marginBottom: "32px", borderBottom: "1px solid var(--border)", paddingBottom: "16px" }}>
        <div className="section-meta">DIRECTORY</div>
        <h1 style={{ fontSize: "28px", margin: "0 0 6px 0" }}>
          Campus Network
        </h1>
        <p style={{ color: "var(--muted)", fontSize: "14px", margin: 0 }}>
          Your verified peer connections and active correspondence requests.
        </p>
      </div>

      {/* PENDING REQUESTS SECTION */}
      {requests.length > 0 && (
        <div style={{ marginBottom: "36px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
            <h2 style={{ fontSize: "16px", margin: 0 }}>Pending Requests</h2>
            <span className="badge" style={{ color: "var(--secondary)" }}>
              {requests.length}
            </span>
          </div>

          {requests.map(req => (
            <div key={req.id} className="card" style={{
              padding: "14px 18px", 
              marginBottom: "8px",
              display: "flex", 
              alignItems: "center", 
              justifyContent: "space-between"
            }}>
              <span style={{ fontWeight: 500, fontSize: "14px", color: "var(--text)" }}>
                @{req.username}
              </span>
              <div style={{ display: "flex", gap: "8px" }}>
                <button 
                  onClick={() => handleAction(req.id, "accept")} 
                  className="btn btn-primary"
                  style={{ height: "30px", padding: "0 12px", fontSize: "12px" }}
                >
                  <IconCheck size={12} />
                  Accept
                </button>
                <button 
                  onClick={() => handleAction(req.id, "decline")} 
                  className="btn btn-ghost"
                  style={{ height: "30px", padding: "0 12px", fontSize: "12px" }}
                >
                  Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CONNECTIONS LIST */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "16px", margin: 0 }}>Active Connections</h2>
        <span className="badge">
          {connections.length}
        </span>
      </div>

      {connections.length === 0 && (
        <div className="card" style={{ textAlign: "center", padding: "48px 20px" }}>
          <div style={{ color: "var(--muted)", marginBottom: "12px" }}>
            <IconUsers size={28} />
          </div>
          <p style={{ color: "var(--muted)", fontSize: "14px", marginBottom: "16px" }}>
            No connections established yet
          </p>
          <button
            onClick={() => navigate("/discover")}
            className="btn btn-secondary"
            style={{ fontSize: "13px" }}
          >
            Discover Campus Peers
          </button>
        </div>
      )}

      {connections.map(user => (
        <div
          key={user.id}
          className="card"
          style={{
            padding: "14px 18px", 
            marginBottom: "8px",
            display: "flex", 
            alignItems: "center", 
            gap: "14px",
            transition: "border-color 0.15s ease"
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor = "var(--muted)"}
          onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border)"}
        >
          <div
            onClick={() => navigate(`/profile/${user.id}`)}
            style={{
              width: "36px", 
              height: "36px", 
              borderRadius: "var(--radius-sm)",
              background: "var(--surface-muted)",
              border: "1px solid var(--border)",
              display: "flex", 
              alignItems: "center", 
              justifyContent: "center",
              fontFamily: "var(--font-mono)", 
              fontSize: "13px", 
              color: "var(--muted)", 
              flexShrink: 0, 
              cursor: "pointer"
            }}
          >
            {user.username?.[0]?.toUpperCase() || "U"}
          </div>

          <div
            onClick={() => navigate(`/profile/${user.id}`)}
            style={{ flex: 1, cursor: "pointer" }}
          >
            <div style={{ fontFamily: "var(--font-serif)", fontWeight: 500, fontSize: "15px", color: "var(--text)" }}>
              @{user.username}
            </div>
            <div style={{ fontSize: "12px", color: "var(--muted)" }}>
              View academic profile
            </div>
          </div>

          <button
            onClick={() => navigate(`/messages/${user.id}`)}
            className="btn btn-secondary"
            style={{ height: "32px", padding: "0 12px", fontSize: "12px" }}
          >
            <IconMessageSquare size={13} />
            Message
          </button>
        </div>
      ))}
    </div>
  );
}

export default Network;