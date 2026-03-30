"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";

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
      <button
        onClick={() => handleUpgrade("pro")}
        disabled={loading}
        className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--rose)] text-white hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {loading ? "Loading..." : "Upgrade to Pro"}
      </button>
      <button
        onClick={() => handleUpgrade("agency")}
        disabled={loading}
        className="px-4 py-2 rounded-lg text-sm font-medium border border-[var(--border)] text-[var(--navy)] hover:bg-[var(--white-deep)] transition-colors disabled:opacity-50"
      >
        Agency
      </button>
      {error && <p className="mt-1.5 text-xs text-[#DC2626]">{error}</p>}
    </div>
  );
}
