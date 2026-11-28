import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { IconSearch, IconUser } from "../components/Icons";

function Discover() {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (query.trim().length > 0) {
        setLoading(true);
        setHasSearched(true);
        api.get(`users/search/?q=${query}`)
          .then(res => {
            setUsers(res.data);
            setLoading(false);
          })
          .catch(() => setLoading(false));
      } else {
        setUsers([]);
        setHasSearched(false);
      }
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [query]);

  return (
    <div className="page discover-neo">
      <div style={{ marginBottom: "32px", borderBottom: "1px solid var(--border)", paddingBottom: "20px" }}>
        <div className="section-meta">CAMPUS DIRECTORY</div>
        <h1 style={{ fontSize: "28px", margin: "0 0 6px 0" }}>
          Discover Students
        </h1>
        <p style={{ color: "var(--muted)", fontSize: "14px", margin: "0 0 20px 0" }}>
          Search members of the academic community by name or field of study.
        </p>

        <div style={{ position: "relative", maxWidth: "480px" }}>
          <div style={{
            position: "absolute",
            left: "12px",
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--muted)",
            display: "flex",
            alignItems: "center"
          }}>
            <IconSearch size={16} />
          </div>
          <input 
            type="text" 
            placeholder="Search by name, handle, or department..." 
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: "36px", height: "40px", borderRadius: "999px" }}
          />
        </div>
      </div>

      {loading ? (
        <div style={{ color: "var(--muted)", fontSize: "13px", padding: "20px 0" }}>
          Searching directory...
        </div>
      ) : (
        <>
          {hasSearched && users.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "48px 24px" }}>
              <div style={{ color: "var(--muted)", marginBottom: "12px" }}>
                <IconSearch size={28} />
              </div>
              <h3 style={{ fontSize: "16px", marginBottom: "6px" }}>No directory matches</h3>
              <p style={{ color: "var(--muted)", fontSize: "13px", margin: 0 }}>
                No students or researchers matched "{query}".
              </p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "16px" }}>
              {users.map(user => (
                <div 
                  key={user.id} 
                  className="card"
                  onClick={() => navigate(`/profile/${user.id}`)}
                  style={{ 
                    cursor: "pointer",
                    display: "flex", 
                    flexDirection: "column", 
                    alignItems: "center", 
                    textAlign: "center",
                    padding: "24px 20px",
                    transition: "border-color 0.15s ease, box-shadow 0.2s ease"
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "var(--muted)"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = "var(--border)"}
                >
                  <div style={{ 
                    width: "56px", 
                    height: "56px", 
                    borderRadius: "var(--radius-sm)", 
                    marginBottom: "12px",
                    background: user.profile_picture ? `url(${user.profile_picture}) center/cover` : "var(--surface-muted)",
                    border: "1px solid var(--border)",
                    display: "flex", 
                    alignItems: "center", 
                    justifyContent: "center",
                    fontFamily: "var(--font-mono)",
                    fontSize: "18px", 
                    color: "var(--muted)"
                  }}>
                    {!user.profile_picture && (user.username?.[0]?.toUpperCase() || <IconUser size={20} />)}
                  </div>
                  <h3 style={{ margin: "0 0 2px 0", fontSize: "15px", color: "var(--text)" }}>
                    @{user.username}
                  </h3>
                  <p style={{ margin: "0 0 16px 0", fontSize: "12px", color: "var(--muted)" }}>
                    {user.major || "General Studies"}
                  </p>
                  <button className="btn btn-secondary" style={{ width: "100%", height: "32px", fontSize: "12px" }}>
                    View Profile
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Discover;