function StatCard({ label, value, subtext, icon, onClick }) {
  return (
    <div
      className="card card-interactive"
      onClick={onClick}
      style={{
        padding: "20px",
        cursor: onClick ? "pointer" : "default",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "12px",
          color: "var(--muted)",
          fontSize: "13px",
          fontWeight: 500,
        }}
      >
        <span>{label}</span>
        {icon}
      </div>
      <div style={{ fontSize: "28px", fontWeight: 600, lineHeight: 1.1 }}>
        {value}
      </div>
      {subtext && (
        <p style={{ fontSize: "13px", color: "var(--muted)", marginTop: "6px" }}>
          {subtext}
        </p>
      )}
    </div>
  );
}

export default StatCard;