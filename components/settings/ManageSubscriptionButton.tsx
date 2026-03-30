"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";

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
      <button
        onClick={handleClick}
        disabled={loading}
        className="px-4 py-2 rounded-lg text-sm font-medium border border-[var(--border)] text-[var(--navy)] hover:bg-[var(--white-deep)] transition-colors disabled:opacity-50"
      >
        {loading ? "Opening..." : "Manage subscription"}
      </button>
      {error && <p className="mt-1.5 text-xs text-[#DC2626]">{error}</p>}
      <p className="mt-1.5 text-[10px] text-[var(--navy-hint)]">
        Change plan, update payment method, cancel, or view invoices.
      </p>
    </div>
  );
}
