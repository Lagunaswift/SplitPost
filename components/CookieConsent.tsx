"use client";

import { useState, useCallback } from "react";
import posthog from "posthog-js";

function getInitialVisibility() {
  if (typeof window === "undefined") return false;
  return !localStorage.getItem("analytics_consent");
}

export function CookieConsent() {
  const [visible, setVisible] = useState(getInitialVisibility);

  const accept = useCallback(() => {
    localStorage.setItem("analytics_consent", "granted");
    posthog.opt_in_capturing();
    setVisible(false);
  }, []);

  const decline = useCallback(() => {
    localStorage.setItem("analytics_consent", "denied");
    posthog.opt_out_capturing();
    setVisible(false);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-sm z-[60] bg-[var(--white)] border border-[var(--border)] rounded-2xl shadow-xl p-5">
      <p className="text-sm text-[var(--navy-soft)] mb-4">
        We use analytics cookies to improve SplitPost. No data is sold or shared with advertisers.
      </p>
      <div className="flex gap-3">
        <button
          onClick={decline}
          className="flex-1 text-sm font-medium text-[var(--navy-soft)] border border-[var(--border)] rounded-lg px-4 py-2 hover:bg-[var(--bg-soft)] transition-colors"
        >
          Decline
        </button>
        <button
          onClick={accept}
          className="flex-1 text-sm font-medium text-white bg-[var(--rose)] rounded-lg px-4 py-2 hover:opacity-90 transition-opacity"
        >
          Accept
        </button>
      </div>
    </div>
  );
}
