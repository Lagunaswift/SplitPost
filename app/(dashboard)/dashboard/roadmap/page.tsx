"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { RoadmapView } from "@/components/roadmap/RoadmapView";
import { LoadingLogo } from "@/components/ui/LoadingLogo";
import type { RoadmapResponse } from "@/lib/types/roadmap";

export default function RoadmapPage() {
  const { getIdToken } = useAuth();
  const [data, setData] = useState<RoadmapResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const token = await getIdToken();
      if (!token || cancelled) return;

      const res = await fetch("/api/roadmap", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (cancelled) return;

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Failed to load roadmap.");
        return;
      }

      const json = await res.json();
      setData(json as RoadmapResponse);
    }

    load();
    return () => { cancelled = true; };
  }, [getIdToken]);

  if (error) {
    return (
      <div className="max-w-[720px] mx-auto py-20 text-center">
        <p className="text-[var(--rose-deep)] text-sm">{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingLogo messages={["Loading roadmap..."]} size={40} />
      </div>
    );
  }

  return <RoadmapView initialData={data} />;
}
