"use client";

import { useState, useEffect, useCallback } from "react";
import { checkUsageLimit } from "@/lib/usage";

export function useUsage(userId: string | undefined) {
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const u = await checkUsageLimit(userId);
    setUsage({ used: u.used, limit: u.limit });
  }, [userId]);

  // Initial fetch on mount or when userId changes. Inlined here (rather than
  // calling refresh()) so the lint rule can see the async/cleanup boundary.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    checkUsageLimit(userId).then((u) => {
      if (!cancelled) setUsage({ used: u.used, limit: u.limit });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { usage, refresh };
}
