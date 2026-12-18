import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Button from "../components/Button";
import Input from "../components/Input";
import { IconAlertCircle } from "../components/Icons";
import "./Welcome.css";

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

function Welcome() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [form, setForm] = useState({
    full_name: "",
    city: "",
    pincode: "",
    occupation_type: "",
    organization: "",
    headline: "",
    interests: "",
    looking_for: [],
    bio: "",
    skills: "",
    linkedin: "",
    twitter: "",
    allow_travel_buddy: true,
    show_city: true,
  });

  useEffect(() => {
    api.get("users/me/")
      .then((res) => {
        const p = res.data.profile || {};
        setForm((prev) => ({
          ...prev,
          full_name: p.full_name || "",
          city: p.city || "",
          pincode: p.pincode || "",
          occupation_type: p.occupation_type || "",
          organization: p.organization || "",
          headline: p.headline || "",
          interests: p.interests || "",
          looking_for: (p.looking_for || "").split(",").map((s) => s.trim()).filter(Boolean),
          bio: p.bio || "",
          skills: p.skills || "",
          linkedin: p.linkedin || "",
          twitter: p.twitter || "",
          allow_travel_buddy: p.allow_travel_buddy !== false,
          show_city: p.show_city !== false,
        }));
        if (p.profile_picture) setPhotoPreview(p.profile_picture);
      })
      .catch(() => {
        // If prefill fails, still show the empty form.
      })
      .finally(() => setLoading(false));
  }, []);

  const setField = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const toggleLookingFor = (value) =>
    setForm((prev) => ({
      ...prev,
      looking_for: prev.looking_for.includes(value)
        ? prev.looking_for.filter((v) => v !== value)
        : [...prev.looking_for, value],
    }));

  const handlePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const validate = () => {
    if (!form.full_name.trim()) return "Please add your full name.";
    if (!form.city.trim()) return "Please add the city you live in.";
    if (!/^\d{6}$/.test(form.pincode.trim()))
      return "Pincode must be exactly 6 digits. It is private and only used for travel-buddy matching.";
    if (!form.occupation_type) return "Please choose who you are.";
    if (!form.organization.trim())
      return form.occupation_type === "student"
        ? "Please add your college name."
        : "Please add your company / organisation name.";
    if (!form.headline.trim())
      return "Please add your role, e.g. B.Tech CSE or Product Designer.";
    if (!form.interests.trim())
      return "Please add at least one interest, e.g. AI, startups, design.";
    if (form.looking_for.length === 0)
      return "Please choose at least one thing you are looking for.";
    return "";
  };

  const handleSave = async () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setError("");
    setSaving(true);
    try {
      const data = new FormData();
      data.append("full_name", form.full_name.trim());
      data.append("city", form.city.trim());
      data.append("pincode", form.pincode.trim());
      data.append("occupation_type", form.occupation_type);
      data.append("organization", form.organization.trim());
      data.append("headline", form.headline.trim());
      data.append("interests", form.interests.trim());
      data.append("looking_for", form.looking_for.join(", "));
      data.append("bio", form.bio.trim());
      data.append("skills", form.skills.trim());
      data.append("linkedin", form.linkedin.trim());
      data.append("twitter", form.twitter.trim());
      data.append("allow_travel_buddy", String(form.allow_travel_buddy));
      data.append("show_city", String(form.show_city));
      if (photoFile) data.append("profile_picture", photoFile);

      const res = await api.put("users/profile/update/", data);
      if (res.data.onboarding_completed) {
        navigate("/");
      } else {
        setError("Some required details are still missing. Please check the form.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      setError(err.response?.data?.error || "Could not save your details. Please try again.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="welcome-page" style={{ textAlign: "center", color: "var(--muted)" }}>
        Loading...
      </div>
    );
  }

  return (
    <div className="welcome-page">
      <div className="welcome-card card">
        <h1 className="welcome-title">Tell us about yourself</h1>
        <p className="welcome-sub">
          This helps people at events know who you are, and helps
          UniVoice find travel buddies near you. Your pincode is
          private and is never shown to anyone.
        </p>

        {error && (
          <div className="welcome-error" role="alert">
            <IconAlertCircle size={15} /> <span>{error}</span>
          </div>
        )}

        <h2 className="welcome-section">About you</h2>
        <Input
          label="Full name *"
          id="welcome-full-name"
          placeholder="e.g. Santosh Kumar"
          value={form.full_name}
          onChange={(e) => setField("full_name", e.target.value)}
          autoFocus
        />
        <div className="welcome-two">
          <Input
            label="City you live in *"
            id="welcome-city"
            placeholder="e.g. Hyderabad"
            value={form.city}
            onChange={(e) => setField("city", e.target.value)}
          />
          <Input
            label="Pincode you live in * (private)"
            id="welcome-pincode"
            placeholder="e.g. 500001"
            value={form.pincode}
            onChange={(e) => setField("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))}
          />
        </div>

        <label className="welcome-label">Who are you? *</label>
        <div className="welcome-chips">
          {OCCUPATIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              className={`welcome-chip ${form.occupation_type === o.value ? "welcome-chip-on" : ""}`}
              onClick={() => setField("occupation_type", o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>

        <Input
          label={form.occupation_type === "student" ? "College name *" : "College / company name *"}
          id="welcome-organization"
          placeholder="e.g. ABC Institute of Technology"
          value={form.organization}
          onChange={(e) => setField("organization", e.target.value)}
        />
        <Input
          label="Your role *"
          id="welcome-headline"
          placeholder="e.g. B.Tech CSE, Product Designer, Founder"
          value={form.headline}
          onChange={(e) => setField("headline", e.target.value)}
        />
        <Input
          label="Interests * (comma separated)"
          id="welcome-interests"
          placeholder="e.g. AI, startups, design"
          value={form.interests}
          onChange={(e) => setField("interests", e.target.value)}
        />

        <label className="welcome-label">What are you looking for on UniVoice? *</label>
        <div className="welcome-chips">
          {LOOKING_FOR.map((o) => (
            <button
              key={o.value}
              type="button"
              className={`welcome-chip ${form.looking_for.includes(o.value) ? "welcome-chip-on" : ""}`}
              onClick={() => toggleLookingFor(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>

        <h2 className="welcome-section">Optional</h2>
        <label className="welcome-label" htmlFor="welcome-bio">Short bio</label>
        <textarea
          id="welcome-bio"
          className="input welcome-textarea"
          rows="3"
          placeholder="One or two lines about you"
          value={form.bio}
          onChange={(e) => setField("bio", e.target.value)}
        />
        <Input
          label="Skills (comma separated)"
          id="welcome-skills"
          placeholder="e.g. React, Python, UI design"
          value={form.skills}
          onChange={(e) => setField("skills", e.target.value)}
        />
        <div className="welcome-two">
          <Input
            label="LinkedIn link"
            id="welcome-linkedin"
            type="url"
            placeholder="https://linkedin.com/in/you"
            value={form.linkedin}
            onChange={(e) => setField("linkedin", e.target.value)}
          />
          <Input
            label="Twitter / X link"
            id="welcome-twitter"
            type="url"
            placeholder="https://x.com/you"
            value={form.twitter}
            onChange={(e) => setField("twitter", e.target.value)}
          />
        </div>

        <label className="welcome-label" htmlFor="welcome-photo">Profile photo</label>
        <div className="welcome-photo-row">
          {photoPreview ? (
            <img className="welcome-photo" src={photoPreview} alt="Profile preview" />
          ) : (
            <div className="welcome-photo welcome-photo-empty">?</div>
          )}
          <input id="welcome-photo" type="file" accept="image/*" onChange={handlePhoto} />
        </div>

        <h2 className="welcome-section">Privacy</h2>
        <label className="welcome-toggle">
          <input
            type="checkbox"
            checked={form.allow_travel_buddy}
            onChange={(e) => setField("allow_travel_buddy", e.target.checked)}
          />
          <span>
            Allow travel-buddy suggestions for my events
            <small>People near your pincode going to the same event can be suggested to you. Your exact pincode is never shown.</small>
          </span>
        </label>
        <label className="welcome-toggle">
          <input
            type="checkbox"
            checked={form.show_city}
            onChange={(e) => setField("show_city", e.target.checked)}
          />
          <span>
            Show my city on my profile
            <small>Only the city name, never your pincode or address.</small>
          </span>
        </label>

        <div style={{ marginTop: "24px" }}>
          <Button variant="primary" fullWidth loading={saving} disabled={saving} onClick={handleSave}>
            {saving ? "Saving..." : "Save and continue"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default Welcome;