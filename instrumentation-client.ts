import posthog from "posthog-js";

// PostHog is disabled in development by default so localhost traffic doesn't
// pollute the dashboard. To verify tracking changes locally, set
// `NEXT_PUBLIC_POSTHOG_DEV=1` in .env.local — this opts in to dev capture.
// Next.js inlines both env values at build time, so this branch is
// dead-code-eliminated from production bundles when the flag is unset.
const shouldInit =
  process.env.NODE_ENV === "production" ||
  process.env.NEXT_PUBLIC_POSTHOG_DEV === "1";

if (shouldInit) {
  const consentGiven =
    typeof window !== "undefined" &&
    localStorage.getItem("analytics_consent") === "granted";

  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_TOKEN!, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    defaults: "2026-01-30",
    opt_out_capturing_by_default: !consentGiven,
    before_send: (event) => {
      if (!event) return event;
      if (
        event.event === "$autocapture" &&
        typeof window !== "undefined" &&
        window.location.pathname !== "/"
      ) {
        return null;
      }
      return event;
    },
  });
}
