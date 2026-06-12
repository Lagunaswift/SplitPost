"use client";

import { useState, useEffect, useCallback } from "react";
import { checkUsageLimit } from "@/lib/usage";

const CACHE_TTL_MS = 30_000;
const cache = new Map<string, { used: number; limit: number; ts: number }>();

export function useUsage(userId: string | undefined) {
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(() => {
    if (!userId) return null;
    const cached = cache.get(userId);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return { used: cached.used, limit: cached.limit };
    }
    return null;
  });

  const refresh = useCallback(async () => {
    if (!userId) return;
    const u = await checkUsageLimit(userId);
    cache.set(userId, { used: u.used, limit: u.limit, ts: Date.now() });
    setUsage({ used: u.used, limit: u.limit });
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const cached = cache.get(userId);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) return;
    let cancelled = false;
    checkUsageLimit(userId).then((u) => {
      if (!cancelled) {
        cache.set(userId, { used: u.used, limit: u.limit, ts: Date.now() });
        setUsage({ used: u.used, limit: u.limit });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { usage, refresh };
}
