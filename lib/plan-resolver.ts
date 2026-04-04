import { User, PLAN_LIMITS } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PlanLimits = Record<string, any>;

/** Returns the plan name the user should see in the UI (accounts for active trial). */
export function getDisplayPlan(user: User): "free" | "pro" | "agency" {
  if (isTrialActive(user)) return user.trial!.plan;
  return user.plan;
}

/** True when the user has an unexpired, unconverted trial with remaining generations. */
export function isTrialActive(user: User): boolean {
  if (!user.trial || user.trial.converted) return false;
  const now = new Date();
  const expiry = new Date(user.trial.expiresAt);
  return now < expiry && user.trial.generationsUsed < user.trial.generationsCap;
}

/** True when the user had a trial that has since expired or been exhausted. */
export function isTrialExpired(user: User): boolean {
  if (!user.trial || user.trial.converted) return false;
  const now = new Date();
  const expiry = new Date(user.trial.expiresAt);
  return now >= expiry || user.trial.generationsUsed >= user.trial.generationsCap;
}

export function getEffectivePlanLimits(user: User): {
  limits: PlanLimits;
  isTrialActive: boolean;
} {
  // Check for active trial
  if (user.trial && !user.trial.converted) {
    const now = new Date();
    const expiry = new Date(user.trial.expiresAt);
    if (now < expiry && user.trial.generationsUsed < user.trial.generationsCap) {
      return {
        limits: {
          ...PLAN_LIMITS[user.trial.plan],
          generations: user.trial.generationsCap,
        },
        isTrialActive: true,
      };
    }
  }

  // Normal plan limits + bonus
  const baseLimits = PLAN_LIMITS[user.plan];
  let bonusGens = 0;

  if (user.bonusGenerations && user.bonusGenerations > 0) {
    const bonusExpired = user.bonusExpiry && new Date(user.bonusExpiry) < new Date();
    if (!bonusExpired) {
      bonusGens = user.bonusGenerations;
    }
  }

  return {
    limits: {
      ...baseLimits,
      generations: baseLimits.generations + bonusGens,
    },
    isTrialActive: false,
  };
}
