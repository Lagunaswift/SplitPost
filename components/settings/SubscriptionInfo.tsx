"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";

interface SubInfo {
  status: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  plan: string;
}

export function SubscriptionInfo() {
  const { getIdToken } = useAuth();
  const [sub, setSub] = useState<SubInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIdToken().then((token) =>
      fetch("/api/stripe/subscription", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
    )
      .then((res) => res.json())
      .then((data) => setSub(data.subscription))
      .catch(() => {})
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return <p className="text-xs text-[var(--navy-hint)]">Loading billing info...</p>;
  }

  if (!sub) {
    return <p className="text-xs text-[var(--navy-hint)]">No active subscription found.</p>;
  }

  const renewDate = new Date(sub.currentPeriodEnd).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-1 text-sm">
      <div className="flex justify-between">
        <span className="text-[var(--navy-faint)]">Status</span>
        <span className="text-[var(--navy)] capitalize">
          {sub.cancelAtPeriodEnd ? "Cancelling" : sub.status}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-[var(--navy-faint)]">
          {sub.cancelAtPeriodEnd ? "Access until" : "Next billing date"}
        </span>
        <span className="text-[var(--navy)]">{renewDate}</span>
      </div>
      {sub.cancelAtPeriodEnd && (
        <p className="text-xs text-[#B45309] mt-1">
          Your subscription will end on {renewDate}. You can resubscribe from the billing portal.
        </p>
      )}
    </div>
  );
}
