import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import api from "../api/axios";
import Input from "../components/Input";
import ImageCropper from "../components/ImageCropper";

const OCCUPATIONS = [
  { value: "student", label: "Student" },
  { value: "working", label: "Working professional" },
  { value: "founder", label: "Founder" },
  { value: "freelancer", label: "Freelancer" },
  { value: "other", label: "Other" },
];

const LOOKING_FOR = [
  { value: "travel_buddies", label: "Travel buddies" },
  { value: "networking", label: "Networking" },
  { value: "co_founder", label: "Co-founder" },
  { value: "job_internship", label: "Job / internship" },
  { value: "friends_at_events", label: "Friends at events" },
];

const cardStyle = {
  background: "var(--surface)", border: "1px solid var(--border)",
  borderRadius: "20px", padding: "32px",
};

const labelStyle = {
  fontSize: "12px", fontWeight: 600, color: "var(--muted)",
  display: "block", marginBottom: "8px",
};

const sectionStyle = { fontSize: "16px", fontWeight: 700, margin: "0 0 16px" };

function Settings() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [myId, setMyId] = useState(null);
  const [username, setUsername] = useState("");

  const avatarInputRef = useRef(null);
  const backdropInputRef = useRef(null);

  const [avatarFile, setAvatarFile] = useState(null);
  const [backdropFile, setBackdropFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [backdropPreview, setBackdropPreview] = useState(null);

  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [removeBackdrop, setRemoveBackdrop] = useState(false);

  const [cropConfig, setCropConfig] = useState({
    isOpen: false,
    imageSrc: null,
    type: null,
    aspect: 1,
  });

  const [formData, setFormData] = useState({
    full_name: "", city: "", pincode: "", occupation_type: "",
    organization: "", headline: "", interests: "", looking_for: [],
    bio: "", skills: "", linkedin: "", twitter: "",
    allow_travel_buddy: true, show_city: true,
  });

  useEffect(() => {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) {
        navigate("/login");
        return;
      }
      setMyId(jwtDecode(token).user_id);

      // users/me/ returns own private fields too (pincode, privacy),
      // so every box below can be prefilled.
      api.get("users/me/")
        .then(res => {
          const profile = res.data.profile || {};
          setUsername(res.data.username);
          setFormData({
            full_name: profile.full_name || "",
            city: profile.city || "",
            pincode: profile.pincode || "",
            occupation_type: profile.occupation_type || "",
            organization: profile.organization || "",
            headline: profile.headline || "",
            interests: profile.interests || "",
            looking_for: (profile.looking_for || "").split(",").map(s => s.trim()).filter(Boolean),
            bio: profile.bio || "",
            skills: profile.skills || "",
            linkedin: profile.linkedin || "",
            twitter: profile.twitter || "",
            allow_travel_buddy: profile.allow_travel_buddy !== false,
            show_city: profile.show_city !== false,
          });
          if (profile.profile_picture) setAvatarPreview(profile.profile_picture);
          if (profile.backdrop) setBackdropPreview(profile.backdrop);
          setLoading(false);
        })
        .catch(() => {
          setMessage({ type: "error", text: "Failed to load profile data." });
          setLoading(false);
        });
    } catch {
      navigate("/login");
    }
  }, [navigate]);

  const setField = (field, value) =>
    setFormData(prev => ({ ...prev, [field]: value }));

  const handleChange = (e) => setField(e.target.name, e.target.value);

  const toggleLookingFor = (value) =>
    setFormData(prev => ({
      ...prev,
      looking_for: prev.looking_for.includes(value)
        ? prev.looking_for.filter(v => v !== value)
        : [...prev.looking_for, value],
    }));

  const handleFileSelect = (e, type, aspect) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setCropConfig({ isOpen: true, imageSrc: reader.result, type, aspect });
      };
      reader.readAsDataURL(file);
    }
    e.target.value = null;
  };

  const handleCropComplete = (croppedFile) => {
    const previewUrl = URL.createObjectURL(croppedFile);
    if (cropConfig.type === "avatar") {
      setAvatarFile(croppedFile);
      setAvatarPreview(previewUrl);
      setRemoveAvatar(false);
    } else {
      setBackdropFile(croppedFile);
      setBackdropPreview(previewUrl);
      setRemoveBackdrop(false);
    }
    setCropConfig({ ...cropConfig, isOpen: false });
  };

  const handleRemoveAvatar = (e) => {
    e.stopPropagation();
    setAvatarFile(null);
    setAvatarPreview(null);
    setRemoveAvatar(true);
  };

  const handleRemoveBackdrop = (e) => {
    e.stopPropagation();
    setBackdropFile(null);
    setBackdropPreview(null);
    setRemoveBackdrop(true);
  };

  const validate = () => {
    if (!formData.full_name.trim()) return "Please add your full name.";
    if (!formData.city.trim()) return "Please add the city you live in.";
    if (!/^\d{6}$/.test(formData.pincode.trim()))
      return "Pincode must be exactly 6 digits. It is private and only used for travel-buddy matching.";
    if (!formData.occupation_type) return "Please choose who you are.";
    if (!formData.organization.trim())
      return formData.occupation_type === "student"
        ? "Please add your college name."
        : "Please add your company / organisation name.";
    if (!formData.headline.trim())
      return "Please add your role, e.g. B.Tech CSE or Product Designer.";
    if (!formData.interests.trim())
      return "Please add at least one interest, e.g. AI, startups, design.";
    if (formData.looking_for.length === 0)
      return "Please choose at least one thing you are looking for.";
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setMessage({ type: "error", text: problem });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSaving(true);
    setMessage({ type: "", text: "" });

    const dataToSend = new FormData();
    dataToSend.append("full_name", formData.full_name.trim());
    dataToSend.append("city", formData.city.trim());
    dataToSend.append("pincode", formData.pincode.trim());
    dataToSend.append("occupation_type", formData.occupation_type);
    dataToSend.append("organization", formData.organization.trim());
    dataToSend.append("headline", formData.headline.trim());
    dataToSend.append("interests", formData.interests.trim());
    dataToSend.append("looking_for", formData.looking_for.join(", "));
    dataToSend.append("bio", formData.bio.trim());
    dataToSend.append("skills", formData.skills.trim());
    dataToSend.append("linkedin", formData.linkedin.trim());
    dataToSend.append("twitter", formData.twitter.trim());
    dataToSend.append("allow_travel_buddy", String(formData.allow_travel_buddy));
    dataToSend.append("show_city", String(formData.show_city));

    if (avatarFile) dataToSend.append("profile_picture", avatarFile);
    if (backdropFile) dataToSend.append("backdrop", backdropFile);
    if (removeAvatar) dataToSend.append("remove_profile_picture", "true");
    if (removeBackdrop) dataToSend.append("remove_backdrop", "true");

    try {
      await api.put("users/profile/update/", dataToSend);
      setMessage({ type: "success", text: "Profile updated successfully!" });
      setTimeout(() => navigate(`/profile/${myId}`), 1500);
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to update profile. Please try again.",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  const chip = (on) => ({
    border: "1px solid var(--border)",
    background: on ? "var(--primary)" : "var(--surface-muted)",
    color: on ? "var(--primary-text)" : "var(--text)",
    borderRadius: "999px", padding: "8px 14px",
    fontSize: "13px", fontWeight: 600, cursor: "pointer",
  });

  if (loading) return <div style={{ display: "flex", justifyContent: "center", padding: "60px" }}><div className="spinner" /></div>;

  return (
    <>
      {cropConfig.isOpen && (
        <ImageCropper
          imageSrc={cropConfig.imageSrc}
          aspect={cropConfig.aspect}
          onCropComplete={handleCropComplete}
          onCancel={() => setCropConfig({ ...cropConfig, isOpen: false })}
        />
      )}

      <div style={{ maxWidth: "700px", margin: "0 auto", paddingBottom: "60px" }}>

        <div className="animate-fadeUp" style={{ marginBottom: "32px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 style={{ fontSize: "32px", fontWeight: 800, marginBottom: "8px" }}>Edit Profile</h1>
            <p style={{ color: "var(--muted)", fontSize: "15px" }}>Everything about you on UniVoice, in one place.</p>
          </div>
          <button onClick={() => navigate(`/profile/${myId}`)} className="btn btn-secondary">
            Cancel
          </button>
        </div>

        {message.text && (
          <div className="animate-fadeUp" style={{
            background: "var(--surface-muted)",
            borderLeft: `3px solid ${message.type === "success" ? "var(--success)" : "var(--error)"}`,
            borderRadius: "10px", padding: "16px", marginBottom: "24px", fontSize: "14px",
            color: "var(--text)", fontWeight: 600
          }}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="animate-fadeUp-1" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>

          {/* Photo & banner */}
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "20px", overflow: "hidden", position: "relative" }}>
            <div
              onClick={() => backdropInputRef.current.click()}
              style={{
                height: "120px",
                background: backdropPreview ? `url(${backdropPreview}) center/cover` : "linear-gradient(135deg, var(--primary), var(--primary-hover))",
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                position: "relative"
              }}
            >
              <div style={{ background: "rgba(0,0,0,0.5)", padding: "4px 12px", borderRadius: "20px", fontSize: "12px", color: "white", fontWeight: 600 }}>
                Click to change banner
              </div>
              {backdropPreview && (
                <button
                  type="button" onClick={handleRemoveBackdrop}
                  style={{
                    position: "absolute", top: "12px", right: "12px", background: "var(--error)",
                    color: "white", border: "none", borderRadius: "8px", padding: "4px 12px", fontSize: "12px", fontWeight: 700, cursor: "pointer"
                  }}
                >Remove</button>
              )}
            </div>
            <input type="file" ref={backdropInputRef} style={{ display: "none" }} accept="image/*" onChange={(e) => handleFileSelect(e, "backdrop", 3)} />

            <div style={{ padding: "0 32px 32px 32px", display: "flex", alignItems: "flex-end", marginTop: "-40px", position: "relative", zIndex: 10 }}>
              <div style={{ position: "relative" }}>
                <div
                  onClick={() => avatarInputRef.current.click()}
                  style={{
                    width: "100px", height: "100px", borderRadius: "24px", background: avatarPreview ? `url(${avatarPreview}) center/cover` : "var(--surface)",
                    border: "4px solid var(--surface)", display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "36px", fontWeight: 800, color: "var(--primary)", cursor: "pointer", position: "relative", overflow: "hidden"
                  }}
                >
                  {!avatarPreview && username && username[0].toUpperCase()}
                  <div style={{ position: "absolute", bottom: 0, background: "rgba(0,0,0,0.6)", width: "100%", textAlign: "center", padding: "4px 0", fontSize: "10px", color: "white" }}>
                    Edit
                  </div>
                </div>
                {avatarPreview && (
                  <button
                    type="button" onClick={handleRemoveAvatar}
                    style={{
                      position: "absolute", top: "-5px", right: "-5px", width: "24px", height: "24px", background: "var(--error)", color: "white",
                      border: "none", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.2)"
                    }}
                  >×</button>
                )}
              </div>
              <input type="file" ref={avatarInputRef} style={{ display: "none" }} accept="image/*" onChange={(e) => handleFileSelect(e, "avatar", 1)} />
            </div>
          </div>

          {/* About you */}
          <div style={cardStyle}>
            <h3 style={sectionStyle}>About you</h3>
            <Input
              label="Full name *"
              id="settings-full-name"
              placeholder="e.g. Santosh Kumar"
              value={formData.full_name}
              onChange={(e) => setField("full_name", e.target.value)}
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <Input
                label="City you live in *"
                id="settings-city"
                placeholder="e.g. Hyderabad"
                value={formData.city}
                onChange={(e) => setField("city", e.target.value)}
              />
              <Input
                label="Pincode you live in * (private)"
                id="settings-pincode"
                placeholder="e.g. 500001"
                value={formData.pincode}
                onChange={(e) => setField("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </div>

            <label style={labelStyle}>Who are you? *</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "18px" }}>
              {OCCUPATIONS.map(o => (
                <button key={o.value} type="button" style={chip(formData.occupation_type === o.value)}
                  onClick={() => setField("occupation_type", o.value)}>
                  {o.label}
                </button>
              ))}
            </div>

            <Input
              label={formData.occupation_type === "student" ? "College name *" : "College / company name *"}
              id="settings-organization"
              placeholder="e.g. ABC Institute of Technology"
              value={formData.organization}
              onChange={(e) => setField("organization", e.target.value)}
            />
            <Input
              label="Your role *"
              id="settings-headline"
              placeholder="e.g. B.Tech CSE, Product Designer, Founder"
              value={formData.headline}
              onChange={(e) => setField("headline", e.target.value)}
            />
            <Input
              label="Interests * (comma separated)"
              id="settings-interests"
              placeholder="e.g. AI, startups, design"
              value={formData.interests}
              onChange={(e) => setField("interests", e.target.value)}
            />

            <label style={labelStyle}>What are you looking for on UniVoice? *</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {LOOKING_FOR.map(o => (
                <button key={o.value} type="button" style={chip(formData.looking_for.includes(o.value))}
                  onClick={() => toggleLookingFor(o.value)}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional */}
          <div style={cardStyle}>
            <h3 style={sectionStyle}>Optional</h3>
            <label style={labelStyle} htmlFor="settings-bio">BIO</label>
            <textarea
              id="settings-bio"
              className="input" name="bio" value={formData.bio} onChange={handleChange}
              placeholder="One or two lines about you"
              style={{ minHeight: "100px", resize: "vertical", width: "100%", marginBottom: "16px" }}
            />
            <Input
              label="Skills (comma separated)"
              id="settings-skills"
              placeholder="e.g. React, Python, UI design"
              value={formData.skills}
              onChange={(e) => setField("skills", e.target.value)}
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <Input
                label="LinkedIn link"
                id="settings-linkedin"
                type="url"
                placeholder="https://linkedin.com/in/you"
                value={formData.linkedin}
                onChange={(e) => setField("linkedin", e.target.value)}
              />
              <Input
                label="Twitter / X link"
                id="settings-twitter"
                type="url"
                placeholder="https://x.com/you"
                value={formData.twitter}
                onChange={(e) => setField("twitter", e.target.value)}
              />
            </div>
          </div>

          {/* Privacy */}
          <div style={cardStyle}>
            <h3 style={sectionStyle}>Privacy</h3>
            <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "14px", fontWeight: 600, marginBottom: "16px", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={formData.allow_travel_buddy}
                onChange={(e) => setField("allow_travel_buddy", e.target.checked)}
                style={{ marginTop: "3px" }}
              />
              <span>
                Allow travel-buddy suggestions for my events
                <small style={{ display: "block", color: "var(--muted)", fontSize: "13px", fontWeight: 400, lineHeight: 1.5, marginTop: "2px" }}>
                  People near your pincode going to the same event can be suggested to you. Your exact pincode is never shown.
                </small>
              </span>
            </label>
            <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "14px", fontWeight: 600, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={formData.show_city}
                onChange={(e) => setField("show_city", e.target.checked)}
                style={{ marginTop: "3px" }}
              />
              <span>
                Show my city on my profile
                <small style={{ display: "block", color: "var(--muted)", fontSize: "13px", fontWeight: 400, lineHeight: 1.5, marginTop: "2px" }}>
                  Only the city name, never your pincode or address.
                </small>
              </span>
            </label>
          </div>

          <button
            type="submit" disabled={saving}
            className="btn btn-primary"
            style={{
              width: "100%", padding: "16px", borderRadius: "12px", fontSize: "16px", fontWeight: 700, cursor: saving ? "default" : "pointer"
            }}>
            {saving ? "Saving..." : "Save Changes"}
          </button>

        </form>
      </div>
    </>
  );
}

export default Settings;