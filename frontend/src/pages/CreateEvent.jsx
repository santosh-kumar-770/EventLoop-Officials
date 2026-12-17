import { useState } from "react";
import api from "../api/axios";
import "./CreateEvent.css";
import Button from "../components/Button";

// Step Component Imports — reused unchanged, so every field from the
// old 16-step form is still collected, just on one scrolling page.
import BasicInfoStep from "../components/event-steps/BasicInfoStep";
import DateTimeStep from "../components/event-steps/DateTimeStep";
import LocationStep from "../components/event-steps/LocationStep";
import OrganizerStep from "../components/event-steps/OrganizerStep";
import RegistrationStep from "../components/event-steps/RegistrationStep";
import EligibilityStep from "../components/event-steps/EligibilityStep";
import ScheduleStep from "../components/event-steps/ScheduleStep";
import SpeakersStep from "../components/event-steps/SpeakersStep";
import PrizesStep from "../components/event-steps/PrizesStep";
import ResourcesStep from "../components/event-steps/ResourcesStep";
import VisibilityStep from "../components/event-steps/VisibilityStep";
import FinalizationStep from "../components/event-steps/FinalizationStep";

function Section({ title, hint, children }) {
  return (
    <section className="create-event-section">
      <h3>{title}</h3>
      {hint ? <p className="create-event-hint">{hint}</p> : null}
      {children}
    </section>
  );
}

function toNumberOrNull(value) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function formatSubmitError(data) {
  if (!data) return "Failed to publish event. Please check your inputs.";
  if (typeof data === "string") return data;
  if (data.detail) return String(data.detail);
  if (data.error) return String(data.error);
  // DRF serializer errors look like { title: ["This field is required."] }
  const parts = Object.entries(data).flatMap(([field, messages]) => {
    const list = Array.isArray(messages) ? messages : [messages];
    return list.map((m) => `${field}: ${m}`);
  });
  return parts.length ? parts.join(" ") : "Failed to publish event. Please check your inputs.";
}

function CreateEvent() {
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    tagline: "",
    description: "",
    category: "Hackathon",
    start_date: "",
    end_date: "",
    // New (optional): registration window. The backend already had
    // these fields, but the old form never sent them.
    registration_opens: "",
    registration_closes: "",
    location_data: { type: "offline" },
    // New (optional): merged into location_data when submitting.
    city: "",
    timezone: "Asia/Kolkata",
    org_name: "",
    contact_email: "",
    linkedin: "",
    registration_required: true,
    max_participants: "",
    target_audience: "students",
    skills: "",
    // New (optional): saved into eligibility when submitting.
    min_age: "",
    language: "",
    what_to_bring: "",
    team_size_min: "",
    team_size_max: "",
    schedule: [],
    speakers: [],
    prizes: [],
    repo: "",
    social: "",
    // New (optional): saved into resources when submitting.
    website_url: "",
    conduct_url: "",
    visibility: "public",
    support_email: "",
    certificates: false,
    terms: false,
  });

  const setField = (field, value) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  const buildPayload = () => {
    const resources = [];
    if (formData.repo) resources.push({ label: "Repository / problem statement", url: formData.repo });
    if (formData.social) resources.push({ label: "Community group", url: formData.social });
    if (formData.website_url) resources.push({ label: "Event website", url: formData.website_url });
    if (formData.conduct_url) resources.push({ label: "Code of conduct / rules", url: formData.conduct_url });
    if (formData.linkedin) resources.push({ label: "Organizer LinkedIn / social", url: formData.linkedin });

    return {
      title: formData.title,
      tagline: formData.tagline,
      description: formData.description,
      category: formData.category,
      start_date: formData.start_date || null,
      end_date: formData.end_date || null,
      registration_opens: formData.registration_opens || null,
      registration_closes: formData.registration_closes || null,
      location_data: {
        ...(formData.location_data || { type: "offline" }),
        city: formData.city || "",
        timezone: formData.timezone || "Asia/Kolkata",
      },
      schedule: (formData.schedule || []).filter((s) => s.time || s.activity),
      speakers: (formData.speakers || []).filter((s) => s.name || s.designation),
      prizes: (formData.prizes || []).filter((p) => p.rank || p.reward),
      resources,
      // The Event model has no separate columns for these, so they
      // are stored in the eligibility JSON field, where they are
      // still saved and readable. No data is silently dropped.
      eligibility: {
        target_audience: formData.target_audience,
        skills: formData.skills,
        registration_required: formData.registration_required,
        max_participants: toNumberOrNull(formData.max_participants),
        min_age: toNumberOrNull(formData.min_age),
        language: formData.language || "",
        what_to_bring: formData.what_to_bring || "",
        team_size_min: toNumberOrNull(formData.team_size_min),
        team_size_max: toNumberOrNull(formData.team_size_max),
        certificates: !!formData.certificates,
        organizer: {
          org_name: formData.org_name || "",
          contact_email: formData.contact_email || "",
          support_email: formData.support_email || "",
        },
      },
      custom_registration_form: [],
      is_public: formData.visibility !== "private",
    };
  };

  const handleSubmit = async () => {
    setSubmitError("");
    if (!formData.title.trim()) {
      setSubmitError("Please add an event title.");
      return;
    }
    if (!formData.description.trim()) {
      setSubmitError("Please add an event description.");
      return;
    }
    if (!formData.terms) {
      setSubmitError("Please accept the Terms & Conditions to publish the event.");
      return;
    }
    setLoading(true);
    try {
      await api.post("events/create/", buildPayload());
      window.location.href = "/events";
    } catch (err) {
      console.error("Error publishing event:", err);
      setSubmitError(formatSubmitError(err.response?.data));
      setTimeout(() => {
        document.getElementById("create-event-error")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 50);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-event-wrapper">
      <div className="create-event-card">
        <div className="event-progress-header">
          <h2>Host an Event</h2>
          <span className="step-indicator">One page</span>
        </div>

        <div className="form-step-content">
          <Section title="Basic info">
            <BasicInfoStep data={formData} update={setFormData} />
          </Section>

          <Section title="Date & time">
            <DateTimeStep data={formData} update={setFormData} />

            <label>Timezone</label>
            <select
              value={formData.timezone}
              onChange={(e) => setField("timezone", e.target.value)}
            >
              <option value="Asia/Kolkata">India — Asia/Kolkata</option>
              <option value="UTC">UTC</option>
              <option value="Asia/Dubai">Dubai — Asia/Dubai</option>
              <option value="Asia/Singapore">Singapore — Asia/Singapore</option>
              <option value="Europe/London">London — Europe/London</option>
              <option value="America/New_York">New York — America/New_York</option>
              <option value="America/Los_Angeles">Los Angeles — America/Los_Angeles</option>
              <option value="Australia/Sydney">Sydney — Australia/Sydney</option>
            </select>

            <label>Registration opens (optional)</label>
            <input
              type="datetime-local"
              value={formData.registration_opens || ""}
              onChange={(e) => setField("registration_opens", e.target.value)}
            />

            <label>Registration closes (optional)</label>
            <input
              type="datetime-local"
              value={formData.registration_closes || ""}
              onChange={(e) => setField("registration_closes", e.target.value)}
            />
          </Section>

          <Section title="Location">
            <LocationStep data={formData} update={setFormData} />

            <label>City (optional)</label>
            <input
              type="text"
              placeholder="e.g. Hyderabad"
              value={formData.city || ""}
              onChange={(e) => setField("city", e.target.value)}
            />
          </Section>

          <Section title="Organizer">
            <OrganizerStep data={formData} update={setFormData} />
          </Section>

          <Section title="Registration & who can join">
            <RegistrationStep data={formData} update={setFormData} />
            <EligibilityStep data={formData} update={setFormData} />

            <label>Minimum age (optional)</label>
            <input
              type="number"
              placeholder="e.g. 18"
              value={formData.min_age || ""}
              onChange={(e) => setField("min_age", e.target.value)}
            />

            <label>Language (optional)</label>
            <input
              type="text"
              placeholder="e.g. English"
              value={formData.language || ""}
              onChange={(e) => setField("language", e.target.value)}
            />

            <label>What to bring / prerequisites (optional)</label>
            <textarea
              rows="3"
              placeholder="Laptop and charger, ID proof, …"
              value={formData.what_to_bring || ""}
              onChange={(e) => setField("what_to_bring", e.target.value)}
            />

            <label>Team size, if it is a team event (optional)</label>
            <div style={{ display: "flex", gap: "10px" }}>
              <input
                type="number"
                placeholder="Min team size"
                value={formData.team_size_min || ""}
                onChange={(e) => setField("team_size_min", e.target.value)}
              />
              <input
                type="number"
                placeholder="Max team size"
                value={formData.team_size_max || ""}
                onChange={(e) => setField("team_size_max", e.target.value)}
              />
            </div>
          </Section>

          <Section title="Schedule">
            <ScheduleStep data={formData} update={setFormData} />
          </Section>

          <Section title="Speakers & mentors">
            <SpeakersStep data={formData} update={setFormData} />
          </Section>

          <Section title="Prizes & rewards">
            <PrizesStep data={formData} update={setFormData} />
          </Section>

          <Section title="Links & resources">
            <ResourcesStep data={formData} update={setFormData} />

            <label>Event website / more info (optional)</label>
            <input
              type="url"
              placeholder="https://example.com/event"
              value={formData.website_url || ""}
              onChange={(e) => setField("website_url", e.target.value)}
            />

            <label>Code of conduct / rules link (optional)</label>
            <input
              type="url"
              placeholder="https://example.com/code-of-conduct"
              value={formData.conduct_url || ""}
              onChange={(e) => setField("conduct_url", e.target.value)}
            />
          </Section>

          <Section title="Visibility & finish">
            <VisibilityStep data={formData} update={setFormData} />
            <FinalizationStep data={formData} update={setFormData} />
          </Section>

          {submitError ? (
            <div id="create-event-error" className="create-event-error" role="alert">
              {submitError}
            </div>
          ) : null}

          <div className="event-nav-actions">
            <Button
              variant="primary"
              loading={loading}
              disabled={loading}
              fullWidth
              onClick={handleSubmit}
            >
              {loading ? "Publishing..." : "Publish Event"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CreateEvent;