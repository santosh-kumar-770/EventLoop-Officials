import { useEffect, useRef, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";

function GoogleAuthButton({ onSuccess, onError, text = "signin_with", disabled = false }) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(336);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setWidth(Math.max(200, Math.floor(el.clientWidth)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={wrapRef}
      className="google-auth-wrap"
      style={disabled ? { opacity: 0.6, pointerEvents: "none" } : undefined}
    >
      <GoogleLogin
        onSuccess={onSuccess}
        onError={onError}
        type="standard"
        theme="outline"
        size="large"
        text={text}
        shape="rectangular"
        logo_alignment="left"
        width={String(width)}
      />
    </div>
  );
}

export default GoogleAuthButton;