"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

export function UpgradeButton() {
  const { getIdToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleUpgrade(plan: "pro" | "agency" = "pro") {
    setLoading(true);
    setError("");
    try {
      const token = await getIdToken();
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start checkout.");
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex gap-2">
      <Button onClick={() => handleUpgrade("pro")} loading={loading} loadingText="Loading...">
        Upgrade to Pro
      </Button>
      <Button variant="outline" onClick={() => handleUpgrade("agency")} disabled={loading}>
        Agency
      </Button>
      {error && <p role="alert" className="mt-1.5 text-caption text-error">{error}</p>}
    </div>
  );
}
