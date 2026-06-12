"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

export function ManageSubscriptionButton() {
  const { getIdToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    setLoading(true);
    setError("");
    try {
      const token = await getIdToken();
      const res = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not open billing portal.");
        return;
      }
      window.open(data.url, "_blank");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Button variant="outline" onClick={handleClick} loading={loading} loadingText="Opening...">
        Manage subscription
      </Button>
      {error && <p role="alert" className="mt-1.5 text-caption text-error">{error}</p>}
      <p className="mt-1.5 text-overline text-[var(--navy-hint)]">
        Change plan, update payment method, cancel, or view invoices.
      </p>
    </div>
  );
}
