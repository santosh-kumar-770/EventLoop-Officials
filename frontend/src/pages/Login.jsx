import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import { GoogleLogin } from "@react-oauth/google";
import { IconAlertCircle } from "../components/Icons";
import Button from "../components/Button";
import Input from "../components/Input";
import GoogleAuthButton from "../components/GoogleAuthButton";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async () => {
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await api.post("auth/login/", {
        email,
        password,
      });

      localStorage.setItem("access_token", res.data.access);
      localStorage.setItem("refresh_token", res.data.refresh);

      navigate(res.data.onboarding_completed ? "/" : "/welcome");;
    } catch (err) {
      const errorMsg =
        err.response?.data?.error || "Invalid email or password";

      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    const credential = credentialResponse?.credential;
    if (!credential) {
      setError("Google sign-in failed. Please try again.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await api.post("auth/google/", { token: credential });
      localStorage.setItem("access_token", res.data.access);
      localStorage.setItem("refresh_token", res.data.refresh);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Google sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError("Google sign-in failed. Please try again.");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "32px 24px",
        background: "var(--bg)",
      }}
    >
      <div style={{ width: "100%", maxWidth: "400px" }}>
        {/* Header / Brand */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div
            style={{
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
            }}
          >
            U
          </div>

          <h1 style={{ fontSize: "24px", fontWeight: 600, color: "var(--text)", marginBottom: "6px" }}>
            UniVoice
          </h1>

          <p style={{ color: "var(--muted)", fontSize: "14px", margin: 0 }}>
            Connect before the event starts
          </p>
        </div>

        {/* Card */}
        <div className="card neo-form" style={{ padding: "32px" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 600, color: "var(--text)", marginBottom: "4px" }}>
            Welcome back
          </h2>
          <p style={{ fontFamily: "var(--font-mono)", color: "var(--muted)", fontWeight: 600, fontSize: "13px", margin: "0 0 20px" }}>
            Sign in to continue
          </p>

          {error && (
            <div
              style={{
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
              }}
            >
              <IconAlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          <Input
            label="Email address"
            id="login-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            autoFocus
          />

          <Input
            label="Password"
            id="login-password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          />

          <Button
            variant="primary"
            fullWidth
            loading={loading}
            onClick={handleLogin}
          >
            {loading ? "Signing in..." : "Sign In"}
          </Button>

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
            text="signin_with"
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
            New to UniVoice?{" "}
            <Link
              to="/register"
              className="link-primary"
            >
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;