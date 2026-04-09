"use client";

import { useCallback } from "react";

export function useGenerationNotification() {
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (typeof window === "undefined" || !("Notification" in window)) return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission === "denied") return false;
    const result = await Notification.requestPermission();
    return result === "granted";
  }, []);

  const notify = useCallback((projectName: string) => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;
    if (!document.hidden) return;
    new Notification("Generation complete", {
      body: `${projectName} — your content is ready`,
      icon: "/Logo/Icon/splitpost-app-icon-192.png",
    });
  }, []);

  const shouldRequestPermission = typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "default";

  return { requestPermission, notify, shouldRequestPermission };
}
