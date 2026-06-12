"use client";

import { useState } from "react";

export function WaitlistForm({ label }: { label: string }) {
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistState, setWaitlistState] = useState<"idle" | "submitting" | "done" | "error">("idle");

  async function submitWaitlist() {
    if (waitlistState === "submitting") return;
    setWaitlistState("submitting");
    try {
      const cookies = document.cookie.split("; ").reduce<Record<string, string>>((acc, c) => {
        const [k, v] = c.split("=");
        if (k && v) acc[k] = v;
        return acc;
      }, {});
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: waitlistEmail, source: cookies.acq_source || "" }),
      });
      if (res.ok) {
        setWaitlistState("done");
        if (typeof window !== 'undefined' && window.rdt) {
          window.rdt('track', 'Lead');
        }
      } else {
        setWaitlistState("error");
      }
    } catch {
      setWaitlistState("error");
    }
  }

  if (waitlistState === "done") {
    return (
      <p className="mt-4 text-sm text-[var(--sage-dark)] font-body">
        You&rsquo;re on the list. We&rsquo;ll email you on launch day.
      </p>
    );
  }

  return (
    <>
      <p className="mt-4 text-sm text-[var(--navy-soft)] font-body">{label}</p>
      <form
        onSubmit={(e) => { e.preventDefault(); submitWaitlist(); }}
        className="mt-3 flex gap-3 max-sm:flex-col"
      >
        <input
          type="email"
          required
          aria-label="Email address"
          placeholder="you@example.com"
          value={waitlistEmail}
          onChange={(e) => {
            setWaitlistEmail(e.target.value);
            if (waitlistState === "error") setWaitlistState("idle");
          }}
          className="flex-1 rounded-3xl border border-[var(--border)] px-5 py-3 text-sm font-body bg-white text-[var(--navy)] placeholder:text-[var(--navy-hint)] focus:outline-none focus:border-[var(--rose)] transition-colors"
        />
        <button
          type="submit"
          disabled={waitlistState === "submitting"}
          className="rounded-3xl bg-[var(--navy)] text-white px-6 py-3 text-sm font-medium hover:shadow-lg transition-shadow disabled:opacity-50 shrink-0"
        >
          {waitlistState === "submitting" ? "Joining..." : "Notify me"}
        </button>
      </form>
      {waitlistState === "error" && (
        <p className="mt-2 text-sm text-[var(--rose)] font-body">
          Something went wrong. Check your email and try again.
        </p>
      )}
    </>
  );
}
