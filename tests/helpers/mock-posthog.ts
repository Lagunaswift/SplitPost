/**
 * PostHog mock for integration tests.
 * Captures all events for assertion.
 */

import { vi } from "vitest";

export interface CapturedEvent {
  distinctId: string;
  event: string;
  properties: Record<string, unknown>;
}

const capturedEvents: CapturedEvent[] = [];

export function getCapturedEvents(): CapturedEvent[] {
  return [...capturedEvents];
}

export function getEventsByName(name: string): CapturedEvent[] {
  return capturedEvents.filter((e) => e.event === name);
}

export function resetCapturedEvents(): void {
  capturedEvents.length = 0;
}

export const mockPostHogCapture = vi.fn(
  (params: { distinctId: string; event: string; properties?: Record<string, unknown> }) => {
    capturedEvents.push({
      distinctId: params.distinctId,
      event: params.event,
      properties: params.properties || {},
    });
  }
);

/**
 * vi.mock factory for @/lib/posthog-server.
 * Use: vi.mock("@/lib/posthog-server", () => posthogMockFactory());
 */
export function posthogMockFactory() {
  return {
    getPostHogServer: () => ({
      capture: mockPostHogCapture,
    }),
  };
}
