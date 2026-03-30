"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-context";

export function DataExportButton() {
  const { getIdToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleExport() {
    setLoading(true);
    setError("");
    try {
      const token = await getIdToken();
      const res = await fetch("/api/account/export", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Export failed.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `splitpost-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        onClick={handleExport}
        disabled={loading}
        className="px-4 py-2 rounded-lg text-sm font-medium border border-[var(--border)] text-[var(--navy)] hover:bg-[var(--white-deep)] transition-colors disabled:opacity-50"
      >
        {loading ? "Preparing export..." : "Export all data"}
      </button>
      {error && <p className="mt-1.5 text-xs text-[#DC2626]">{error}</p>}
      <p className="mt-1.5 text-[10px] text-[var(--navy-hint)]">
        Downloads a JSON file with your projects, voice profiles, generation history, and articles. Limited to once per hour.
      </p>
    </div>
  );
}
