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

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch, deferred to post-launch
    refresh();
  }, [refresh]);

  return { usage, refresh };
}
