"use client";

import { useState, useEffect } from "react";

export function BetalistBanner() {
  const [isBetalist, setIsBetalist] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const source = params.get("utm_source");
    const promo = params.get("promo");
    const ref = params.get("ref");
    if (source) {
      document.cookie = `acq_source=${source};path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
    }
    if (promo) {
      document.cookie = `promo_code=${promo.toUpperCase()};path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
    }
    if ((ref && ref.toLowerCase() === "betalist") || (source && source.toLowerCase() === "betalist")) {
      document.cookie = `acq_source=betalist;path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
      document.cookie = `ref_betalist=1;path=/;max-age=${60 * 60 * 24 * 30};SameSite=Lax`;
      queueMicrotask(() => setIsBetalist(true));
    }
  }, []);

  if (!isBetalist) return null;

  return (
    <div className="bg-[var(--rose)] text-white text-center text-sm py-2.5 px-4 font-medium">
      Thanks for joining the beta from BetaList. Sign up to claim 2 bonus generations free.
    </div>
  );
}
