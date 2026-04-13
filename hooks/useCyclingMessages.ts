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
  const [prevMessages, setPrevMessages] = useState(messages);

  // Reset index when messages array reference changes. Setting state during
  // render is the canonical pattern for "derive state from props".
  if (prevMessages !== messages) {
    setPrevMessages(messages);
    setIndex(0);
  }

  useEffect(() => {
    if (messages.length <= 1) return;

    const interval = setInterval(() => {
      setIndex((i) => (i + 1) % messages.length);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [messages, intervalMs]);

  return messages[index] ?? "";
}
