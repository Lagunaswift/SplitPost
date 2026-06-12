"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import posthog from "posthog-js";
import { track, EVENTS } from "@/lib/analytics-events";

const SCROLL_DEPTH_THRESHOLDS = [25, 50, 75, 100] as const;
const BOUNCE_THRESHOLD_MS = 10_000;

/**
 * Derive a meaningful label for a clicked button. Priority order:
 *   1. `data-track` / `data-analytics-id` — explicit opt-in override for CTAs
 *   2. `aria-label` — handles icon-only buttons that have no text content
 *   3. Trimmed text content, capped at 120 chars
 *   4. "(no label)" fallback
 */
function getButtonLabel(el: HTMLElement): string {
  const explicit =
    el.getAttribute("data-track") || el.getAttribute("data-analytics-id");
  if (explicit) return explicit;
  const ariaLabel = el.getAttribute("aria-label");
  if (ariaLabel) return ariaLabel.trim();
  const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 120);
  return text || "(no label)";
}

/**
 * Derive a structural location hint for a clicked element. Walks up to the
 * nearest section with an id or a semantic landmark tag.
 */
function getElementLocation(el: Element): string {
  const tagged = el.closest<HTMLElement>("[data-analytics-section]");
  if (tagged) return tagged.getAttribute("data-analytics-section") || "tagged";
  const withId = el.closest<HTMLElement>("section[id], nav[id], header[id], footer[id], main[id]");
  if (withId) return `#${withId.id}`;
  const landmark = el.closest<HTMLElement>("nav, header, footer, main, aside, section, article");
  if (landmark) return landmark.tagName.toLowerCase();
  return "body";
}

/**
 * Bounce events fire during page unload, when posthog-js's normal send queue
 * is unreliable. We bypass the SDK and POST directly to the capture endpoint
 * via `navigator.sendBeacon()`, which browsers guarantee will be delivered
 * even as the document tears down. Falls back silently if sendBeacon or the
 * env vars are unavailable (dev without the opt-in flag, old browsers, etc).
 */
function fireQuickBounce(properties: Record<string, unknown>) {
  if (typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") {
    return;
  }
  const token = process.env.NEXT_PUBLIC_POSTHOG_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!token || !host) return;

  let distinctId = "anonymous";
  try {
    distinctId = posthog.get_distinct_id?.() || distinctId;
  } catch {
    /* posthog not initialized (dev without opt-in) — use anonymous */
  }

  const payload = {
    api_key: token,
    event: "quick_bounce",
    distinct_id: distinctId,
    properties: {
      ...properties,
      $current_url: window.location.href,
      $lib: "analytics-tracker-beacon",
    },
  };

  try {
    const body = new Blob([JSON.stringify(payload)], {
      type: "application/json",
    });
    navigator.sendBeacon(`${host}/capture/`, body);
  } catch {
    /* sendBeacon can throw if the payload is too large — silently drop */
  }
}

export function AnalyticsTracker() {
  const pathname = usePathname();
  const sessionMountedAtRef = useRef<number | null>(null);
  const hasNavigatedRef = useRef(false);
  const bounceFiredRef = useRef(false);
  const firedDepthsRef = useRef<Set<number>>(new Set());
  const isInitialPathnameEffectRef = useRef(true);

  // Capture session start timestamp on mount.
  useEffect(() => {
    sessionMountedAtRef.current = Date.now();
  }, []);

  // Reset per-page state on App Router SPA navigations.
  // The first effect run is the initial mount, not a navigation — skip it.
  useEffect(() => {
    if (isInitialPathnameEffectRef.current) {
      isInitialPathnameEffectRef.current = false;
      return;
    }
    hasNavigatedRef.current = true;
    firedDepthsRef.current = new Set();
  }, [pathname]);

  // Unified click handler: button clicks AND outbound link clicks.
  // Single DOM walk from the click target upward — first actionable ancestor
  // wins, so a single click fires at most ONE of button_clicked or
  // outbound_link_clicked (never both).
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;

      let node: Element | null = target;
      while (node && node !== document.body) {
        const tagName = node.tagName;

        if (tagName === "BUTTON" || node.getAttribute("role") === "button") {
          const btn = node as HTMLButtonElement;

          // Suppress button_clicked for real submit buttons inside real forms.
          // The form_submitted event carries the intent — firing both would
          // double-count a single user action.
          const isRealSubmitButton =
            tagName === "BUTTON" && btn.type === "submit" && btn.form != null;
          if (isRealSubmitButton) return;

          track(EVENTS.BUTTON_CLICKED, {
            button_text: getButtonLabel(btn),
            location: getElementLocation(btn),
            pathname: window.location.pathname,
          });
          return;
        }

        if (tagName === "A" && (node as HTMLAnchorElement).hasAttribute("href")) {
          const anchor = node as HTMLAnchorElement;
          const rawHref = anchor.getAttribute("href") || "";
          try {
            const url = new URL(rawHref, window.location.href);
            if (!url.protocol.startsWith("http")) return;
            if (url.origin === window.location.origin) return;
            track(EVENTS.OUTBOUND_LINK_CLICKED, {
              destination_url: url.href,
              destination_host: url.host,
              link_text: getButtonLabel(anchor),
              pathname: window.location.pathname,
            });
          } catch {
            /* malformed href — ignore */
          }
          return;
        }

        node = node.parentElement;
      }
    };
    document.addEventListener("click", handleClick, { capture: true });
    return () =>
      document.removeEventListener("click", handleClick, { capture: true });
  }, []);

  // Form submissions. Capture phase so we catch forms that
  // preventDefault + stopPropagation in their own handlers.
  useEffect(() => {
    const handleSubmit = (e: SubmitEvent) => {
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      const formName =
        form.getAttribute("data-form-name") ||
        form.getAttribute("name") ||
        form.id ||
        "(unnamed)";
      const fieldCount = form.querySelectorAll(
        "input:not([type='hidden']):not([type='submit']):not([type='button']), textarea, select"
      ).length;
      track(EVENTS.FORM_SUBMITTED, {
        form_name: formName,
        field_count: fieldCount,
        pathname: window.location.pathname,
      });
    };
    document.addEventListener("submit", handleSubmit, { capture: true });
    return () =>
      document.removeEventListener("submit", handleSubmit, { capture: true });
  }, []);

  // Scroll depth thresholds (25/50/75/100). Throttled via rAF. Resets on
  // pathname change so a user can hit the same thresholds on every page.
  // Short pages (scrollable === 0) fire 100% immediately since the user has
  // already seen the whole page.
  useEffect(() => {
    let rafScheduled = false;
    const compute = () => {
      rafScheduled = false;
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const viewport = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      const scrollable = docHeight - viewport;
      const fired = firedDepthsRef.current;

      if (scrollable <= 0) {
        if (!fired.has(100)) {
          fired.add(100);
          track(EVENTS.SCROLL_DEPTH_REACHED, {
            depth_percentage: 100,
            pathname: window.location.pathname,
            note: "page_fit_in_viewport",
          });
        }
        return;
      }

      const percent = Math.min(
        100,
        Math.round(((scrollTop + viewport) / docHeight) * 100)
      );
      for (const threshold of SCROLL_DEPTH_THRESHOLDS) {
        if (percent >= threshold && !fired.has(threshold)) {
          fired.add(threshold);
          track(EVENTS.SCROLL_DEPTH_REACHED, {
            depth_percentage: threshold,
            pathname: window.location.pathname,
          });
        }
      }
    };
    const onScroll = () => {
      if (!rafScheduled) {
        rafScheduled = true;
        requestAnimationFrame(compute);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // Check immediately in case the page starts short or already scrolled.
    compute();
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // Bounce: fires on `pagehide` if the user is leaving within 10 seconds of
  // first landing AND has never navigated within the site. SPA navigation
  // counts as engagement and disqualifies the bounce.
  //
  // CRITICAL: uses navigator.sendBeacon directly (see fireQuickBounce above),
  // NOT posthog.capture, because the SDK's send queue is unreliable during
  // page unload. sendBeacon is the only transport browsers guarantee to
  // deliver past document teardown.
  useEffect(() => {
    const onPagehide = () => {
      if (bounceFiredRef.current) return;
      const startedAt = sessionMountedAtRef.current;
      if (startedAt === null) return;
      const elapsed = Date.now() - startedAt;
      if (elapsed >= BOUNCE_THRESHOLD_MS) return;
      if (hasNavigatedRef.current) return;
      bounceFiredRef.current = true;
      fireQuickBounce({
        time_on_page_ms: elapsed,
        pathname: window.location.pathname,
      });
    };
    window.addEventListener("pagehide", onPagehide);
    return () => window.removeEventListener("pagehide", onPagehide);
  }, []);

  return null;
}
