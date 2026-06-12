import posthog from "posthog-js";

export const EVENTS = {
  // Auth
  AUTH_SIGNUP_COMPLETED: "auth.signup_completed",
  AUTH_LOGIN_COMPLETED: "auth.login_completed",

  // Onboarding
  ONBOARDING_COMPLETED: "onboarding.completed",

  // Generation (server-side)
  GENERATION_STARTED: "generation.started",
  GENERATION_COMPLETED: "generation.completed",
  GENERATION_FAILED: "generation.failed",
  USER_ACTIVATED: "user.activated",

  // Blog generation (server-side)
  BLOG_GENERATION_STARTED: "blog_generation.started",
  BLOG_GENERATION_COMPLETED: "blog_generation.completed",
  BLOG_GENERATION_FAILED: "blog_generation.failed",

  // Subscription (server-side)
  UPGRADE_CHECKOUT_STARTED: "upgrade.checkout_started",
  UPGRADE_COMPLETED: "upgrade.completed",
  SUBSCRIPTION_PLAN_CHANGED: "subscription.plan_changed",
  SUBSCRIPTION_PAST_DUE: "subscription.past_due",
  SUBSCRIPTION_DOWNGRADED: "subscription.downgraded",
  SUBSCRIPTION_CANCELLED: "subscription.cancelled",
  PAYMENT_FAILED: "payment.failed",

  // Account
  ACCOUNT_DELETED: "account.deleted",

  // Trial (server-side)
  TRIAL_ACTIVATED: "trial.activated",
  TRIAL_EXPIRY_REMINDED: "trial.expiry_reminded",

  // Email (server-side)
  EMAIL_VERIFICATION_COMPLETED: "email_verification.completed",

  // Roadmap
  ROADMAP_VIEWED: "roadmap.viewed",
  ROADMAP_VOTED: "roadmap.voted",
  ROADMAP_UNVOTED: "roadmap.unvoted",
  ROADMAP_UPGRADE_CTA_SHOWN: "roadmap.upgrade_cta_shown",
  ROADMAP_UPGRADE_CTA_CLICKED: "roadmap.upgrade_cta_clicked",

  // Auto-tracker
  BUTTON_CLICKED: "button_clicked",
  OUTBOUND_LINK_CLICKED: "outbound_link_clicked",
  FORM_SUBMITTED: "form_submitted",
  SCROLL_DEPTH_REACHED: "scroll_depth_reached",
  QUICK_BOUNCE: "quick_bounce",

  // Cron (server-side)
  CRON_NEW_USER_ALERT_SENT: "cron.new_user_alert_sent",
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];

export function track(event: EventName, properties?: Record<string, unknown>) {
  try {
    posthog.capture(event, properties);
  } catch {
    // PostHog not initialized yet — swallow silently
  }
}
