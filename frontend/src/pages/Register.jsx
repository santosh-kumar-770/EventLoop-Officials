import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import GoogleAuthButton from "../components/GoogleAuthButton";
import api from "../api/axios";
import { IconAlertCircle } from "../components/Icons";
import Button from "../components/Button";
import Input from "../components/Input";

function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async () => {
    if (!username || !password) { setError("Username and password are required"); return; }
    setError("");
    setLoading(true);
    try {
      await api.post("users/register/", { username, password, email });
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");
    try {
      const res = await api.post("auth/google/", { token: credentialResponse.credential });
      localStorage.setItem("access_token", res.data.access);
      localStorage.setItem("refresh_token", res.data.refresh);
      navigate(res.data.onboarding_completed ? "/" : "/welcome");;
    } catch (err) {
      setError(err.response?.data?.error || "Google sign-up failed");
    }
  };

  const handleGoogleError = () => {
    setError("Google sign-up failed");
  };

  const fields = [
    { label: "Username", key: "username", type: "text", placeholder: "choose_a_username", value: username, set: setUsername },
    { label: "Email address", key: "email", type: "email", placeholder: "you@example.com", value: email, set: setEmail },
    { label: "Password", key: "password", type: "password", placeholder: "••••••••", value: password, set: setPassword },
  ];

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "32px 24px",
      background: "var(--bg)",
    }}>
      <div style={{ width: "100%", maxWidth: "400px" }}>

        {/* Header / Brand */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "40px",
            height: "40px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--border)",
            background: "var(--surface)",
            color: "var(--text)",
            fontFamily: "var(--font-body)",
            fontSize: "18px",
            fontWeight: 700,
            marginBottom: "16px",
          }}>
            U
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 600, color: "var(--text)", marginBottom: "6px" }}>
            UniVoice
          </h1>
          <p style={{ color: "var(--muted)", fontSize: "14px", margin: 0 }}>
            Connect before the event starts
          </p>
        </div>

        <div className="card neo-form" style={{ padding: "32px" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 600, color: "var(--text)", marginBottom: "4px" }}>
            Create your account
          </h2>
          <p style={{ fontFamily: "var(--font-mono)", color: "var(--muted)", fontWeight: 600, fontSize: "13px", margin: "0 0 20px" }}>
            Meet people at your next event
          </p>

          {error && (
            <div style={{
              background: "rgba(229, 72, 77, 0.1)",
              border: "1px solid var(--error)",
              borderRadius: "var(--radius-sm)",
              padding: "10px 14px",
              marginBottom: "20px",
              fontSize: "13px",
              color: "var(--error)",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}>
              <IconAlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          {fields.map(({ label, key, type, placeholder, value, set }) => (
            <Input
              key={key}
              label={label}
              id={`register-${key}`}
              type={type}
              placeholder={placeholder}
              value={value}
              onChange={e => set(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleRegister()}
            />
          ))}

          <div style={{ marginTop: "8px" }}>
            <Button
              variant="primary"
              fullWidth
              loading={loading}
              onClick={handleRegister}
            >
              {loading ? "Creating account..." : "Create Account"}
            </Button>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              margin: "20px 0",
              color: "var(--muted)",
              fontSize: "12px",
            }}
          >
            <div style={{ flex: 1, height: "3px", background: "var(--muted)", borderRadius: "5px" }} />
            or
            <div style={{ flex: 1, height: "3px", background: "var(--muted)", borderRadius: "5px" }} />
          </div>

          <GoogleAuthButton
            text="signup_with"
            disabled={loading}
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
          />

          <div
            style={{
              textAlign: "center",
              marginTop: "24px",
              paddingTop: "20px",
              borderTop: "1px solid var(--border)",
              fontSize: "13px",
              color: "var(--muted)",
            }}
          >
            Already have an account?{" "}
            <Link
              to="/login"
              className="link-primary"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;