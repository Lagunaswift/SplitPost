import { useState, useEffect } from "react";

interface UseCyclingMessagesOptions {
  messages: string[];
  intervalMs?: number;   // time between message changes (default 1800ms)
  fadeMs?: number;       // fade duration in ms (default 300ms) — for CSS reference only
}

export function useCyclingMessages({
  messages,
  intervalMs = 1800,
}: UseCyclingMessagesOptions): string {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (messages.length <= 1) return;

    const interval = setInterval(() => {
      setIndex((i) => (i + 1) % messages.length);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [messages, intervalMs]);

  // Reset to 0 if messages array changes (new context)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset on messages change, deferred to post-launch
    setIndex(0);
  }, [messages]);

  return messages[index] ?? "";
}
