import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { sendConnectionRequest } from "../api/connections";
import { IconCheck, IconUser } from "./Icons";

function UserCard({ user }) {
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  const sendRequest = async () => {
    try {
      await sendConnectionRequest(user.id);
      setSent(true);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div 
      className="card"
      style={{
        padding: "16px 20px",
        marginBottom: "10px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        transition: "border-color 0.15s ease",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <div style={{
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
          flexShrink: 0
        }}>
          {user.username?.[0]?.toUpperCase() || <IconUser size={16} />}
        </div>
        <div>
          <div
            onClick={() => navigate(`/profile/${user.id}`)}
            style={{
              fontFamily: "var(--font-serif)",
              fontWeight: 500,
              fontSize: "15px",
              color: "var(--text)",
              cursor: "pointer",
              marginBottom: "2px",
            }}
          >
            @{user.username}
          </div>
          {user.mutual_connections > 0 && (
            <div style={{ fontSize: "12px", color: "var(--muted)" }}>
              {user.mutual_connections} mutual connection{user.mutual_connections !== 1 ? "s" : ""}
            </div>
          )}
        </div>
      </div>

      <button
        onClick={sendRequest}
        disabled={sent}
        className={sent ? "btn btn-ghost" : "btn btn-secondary"}
        style={{
          height: "32px",
          padding: "0 14px",
          fontSize: "12px",
        }}
      >
        {sent ? (
          <>
            <IconCheck size={12} style={{ color: "var(--success)" }} />
            Requested
          </>
        ) : (
          "Connect"
        )}
      </button>
    </div>
  );
}

export default UserCard;