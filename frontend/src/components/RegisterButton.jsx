import { useState, useEffect } from "react";
import api from "../api/axios";
import Button from "./Button";
import { IconCheck } from "./Icons";

function RegisterButton({ eventId }) {
  const [isRegistered, setIsRegistered] = useState(false);
  const [loading, setLoading] = useState(false);

  // Check if user is already registered on mount
  useEffect(() => {
    api.get("registrations/my/").then(res => {
      const registered = res.data.some(r => r.event_id === eventId);
      setIsRegistered(registered);
    });
  }, [eventId]);

  const toggleRegistration = async () => {
    setLoading(true);
    try {
      if (isRegistered) {
        await api.delete(`registrations/cancel/${eventId}/`);
      } else {
        await api.post(`registrations/register/${eventId}/`);
      }
      setIsRegistered(!isRegistered);
    } catch (err) {
      console.error("Failed to update registration", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant={isRegistered ? "secondary" : "primary"}
      loading={loading}
      onClick={toggleRegistration}
    >
      {isRegistered ? (
        <>
          <IconCheck size={16} />
          Registered
        </>
      ) : (
        "Register Now"
      )}
    </Button>
  );
}

export default RegisterButton;