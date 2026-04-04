# SplitPost — Promotional Features Implementation Spec

## Context

Gross margins are 90-93% on paid tiers. API cost per generation is $0.07. This means promotional generation credits cost pennies per user. These features exist to drive conversion (free to paid), reduce churn (paid users staying), and grow organically (referrals).

Ship in priority order. Each feature is independent.

---

## 1. FREE PRO TRIAL (7 days, capped at 5 generations)

**Priority:** Ship first. Highest conversion leverage.

### How it works

A free user activates a 7-day Pro trial from the dashboard or a prompt after hitting their free tier limit. No credit card required. During the trial they get Pro-level access (all platforms, 7 pillars, carousel rendering, emotional triggers, ad copy for Meta + Google Search) but capped at 5 generations instead of Pro's 15. After 7 days or 5 generations (whichever comes first), they revert to free.

### User document changes — `lib/types.ts`

Add to the `User` interface:

```typescript
// Promotional fields
trial?: {
  plan: "pro";                // Which plan they are trialling
  startedAt: string;          // ISO 8601
  expiresAt: string;          // ISO 8601 (startedAt + 7 days)
  generationsUsed: number;    // Tracked separately from main generationsUsed
  generationsCap: number;     // 5 for the standard trial
  converted: boolean;         // Did they upgrade during or after trial
};
```

### Usage check changes — `lib/usage-admin.ts`

Update `checkUsageLimit` to account for active trials:

```typescript
// After loading user data, before the existing limit check:

// Check for active trial
if (data.trial && !data.trial.converted) {
  const trialExpiry = new Date(data.trial.expiresAt);
  if (now < trialExpiry && data.trial.generationsUsed < data.trial.generationsCap) {
    // Trial is active — use trial limits
    return {
      allowed: true,
      used: data.trial.generationsUsed,
      limit: data.trial.generationsCap,
      activeTrial: true,
    };
  }
  // Trial expired or exhausted — fall through to normal plan check
}
```

Also update `incrementUsage` to increment `trial.generationsUsed` when a trial is active, not the main `generationsUsed`.

### Plan resolution — `lib/usage-admin.ts` or new `lib/plan-resolver.ts`

The generate route currently reads `PLAN_LIMITS[user.plan]`. During an active trial, it needs to read `PLAN_LIMITS[user.trial.plan]` instead, but with the generation cap overridden to `trial.generationsCap`.

Create a helper:

```typescript
export function getEffectivePlanLimits(user: User): {
  limits: typeof PLAN_LIMITS["free"];
  isTrialActive: boolean;
} {
  if (user.trial && !user.trial.converted) {
    const now = new Date();
    const expiry = new Date(user.trial.expiresAt);
    if (now < expiry && user.trial.generationsUsed < user.trial.generationsCap) {
      return {
        limits: {
          ...PLAN_LIMITS[user.trial.plan],
          generations: user.trial.generationsCap,  // Override gen cap
        },
        isTrialActive: true,
      };
    }
  }
  return {
    limits: PLAN_LIMITS[user.plan],
    isTrialActive: false,
  };
}
```

Replace all `PLAN_LIMITS[user.plan]` lookups in `generate/route.ts` and `generate-ad/route.ts` with this helper.

### API route — `POST /api/trial/activate`

```typescript
// Validates:
// - User is on free plan
// - User has not had a trial before (check trial field exists)
// - Sets trial object on user doc
// Response: { ok: true, expiresAt: string }
```

One trial per account, ever. No reactivation. Store the trial object permanently so you can check `trial.converted` for analytics.

### UI — Dashboard

**Trigger points (show trial CTA):**

1. After hitting the free generation limit (in the "limit reached" error state)
2. When trying to select a locked platform (the upgrade prompt)
3. On the dashboard usage widget when at 2/3 or 3/3 generations used
4. As a dismissible banner on the dashboard for users who have used all 3 free gens

**Trial CTA copy:**
"Try Pro free for 7 days. 5 generations, all platforms, carousel rendering. No card needed."

**During active trial, show on dashboard:**
- "Pro trial: X of 5 generations used"
- "Trial ends [date]"
- "Upgrade to Pro" button (persistent, not dismissible)

**After trial expires:**
- "Your Pro trial ended. You used X of 5 generations."
- "Upgrade to keep all platforms and carousel rendering."

### Firestore security rules

No client-side trial creation. The `/api/trial/activate` route uses Admin SDK. Add read-only access for the trial field on the user's own document (already covered by existing user doc rules).

### Files to modify

1. `lib/types.ts` — Add `trial` to User interface
2. `lib/usage-admin.ts` — Update `checkUsageLimit` and `incrementUsage` for trial awareness
3. New: `lib/plan-resolver.ts` — `getEffectivePlanLimits()` helper
4. `app/api/generate/route.ts` — Use `getEffectivePlanLimits` instead of direct `PLAN_LIMITS` lookup
5. `app/api/generate-ad/route.ts` — Same
6. New: `app/api/trial/activate/route.ts` — Trial activation endpoint
7. `app/(dashboard)/dashboard/page.tsx` — Trial status display + CTA
8. `app/(dashboard)/dashboard/projects/[id]/page.tsx` — Trial CTA on limit-reached states

### Files NOT to modify

- `PLAN_LIMITS` in `lib/types.ts` — No changes to the plan definitions themselves
- Stripe configuration — Trials are free, no billing changes
- `firestore.rules` — Existing user doc rules cover the new field

---

## 2. BONUS GENERATIONS

**Priority:** Ship second. Simplest to implement, covers holiday promos, power user rewards, and launch promotions.

### How it works

A `bonusGenerations` field on the user document. Added to the plan limit when checking usage. Can be set manually (admin), by a scheduled function (holiday), or by trigger (power user detection). Bonus gens do not roll over between billing periods by default, but a `bonusExpiry` field controls this.

### User document changes — `lib/types.ts`

Add to the `User` interface:

```typescript
bonusGenerations?: number;       // Extra gens on top of plan limit
bonusExpiry?: string;            // ISO 8601 — if set, bonus zeroes after this date
bonusReason?: string;            // "holiday_2026", "power_user", "launch_promo", "referral"
```

### Usage check changes — `lib/usage-admin.ts`

In `checkUsageLimit`, change the limit calculation:

```typescript
// Current:
const limit = PLAN_LIMITS[data.plan].generations;

// New:
let limit = PLAN_LIMITS[data.plan].generations;

// Add bonus if active
if (data.bonusGenerations && data.bonusGenerations > 0) {
  const bonusExpired = data.bonusExpiry && new Date(data.bonusExpiry) < now;
  if (!bonusExpired) {
    limit += data.bonusGenerations;
  } else {
    // Expired — clear bonus (fire-and-forget, don't block the transaction)
    transaction.update(userRef, {
      bonusGenerations: 0,
      bonusExpiry: null,
      bonusReason: null,
    });
  }
}
```

Also update `getEffectivePlanLimits` from Feature 1 to include bonus gens in its calculation.

### Admin utility — `lib/admin-actions.ts` (new file)

```typescript
export async function grantBonusGenerations(
  userId: string,
  count: number,
  reason: string,
  expiryDays?: number
): Promise<void> {
  const db = getAdminDb();
  const update: Record<string, unknown> = {
    bonusGenerations: FieldValue.increment(count),
    bonusReason: reason,
  };
  if (expiryDays) {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + expiryDays);
    update.bonusExpiry = expiry.toISOString();
  }
  await db.collection("users").doc(userId).update(update);
}

export async function grantBonusToBatch(
  userIds: string[],
  count: number,
  reason: string,
  expiryDays?: number
): Promise<void> {
  const db = getAdminDb();
  const batch = db.batch();
  for (const uid of userIds) {
    const ref = db.collection("users").doc(uid);
    const update: Record<string, unknown> = {
      bonusGenerations: FieldValue.increment(count),
      bonusReason: reason,
    };
    if (expiryDays) {
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + expiryDays);
      update.bonusExpiry = expiry.toISOString();
    }
    batch.update(ref, update);
  }
  await batch.commit();
}

// Grant bonus to ALL paid users (for holidays)
export async function grantBonusToAllPaid(
  count: number,
  reason: string,
  expiryDays: number
): Promise<number> {
  const db = getAdminDb();
  const paidUsers = await db.collection("users")
    .where("plan", "in", ["pro", "agency"])
    .get();
  
  const userIds = paidUsers.docs.map(d => d.id);
  await grantBonusToBatch(userIds, count, reason, expiryDays);
  return userIds.length;
}
```

### Admin API route — `POST /api/admin/bonus`

Protected by an admin check (either a Firestore `isAdmin` field on the user doc, or a hardcoded admin UID check for now).

```typescript
// Body: { userId?: string, allPaid?: boolean, count: number, reason: string, expiryDays?: number }
// If userId: grant to one user
// If allPaid: true: grant to all pro + agency users
```

This is your interface for running promotions. No UI needed initially — call it from a script or Postman.

### UI — Dashboard

Show bonus gens in the usage widget:

```
Generations: 12 / 15 (+5 bonus)
```

If bonus has an expiry, show it:

```
+5 bonus generations (expires 31 Dec)
```

### Promotional scenarios this covers

| Scenario | count | reason | expiryDays | Trigger |
|----------|-------|--------|------------|---------|
| Launch month double gens | 15 (Pro) / 40 (Agency) | "launch_promo" | 30 | Manual, one-time at launch |
| Christmas bonus | 5 | "holiday_christmas_2026" | 14 | Manual or scheduled |
| Black Friday | 10 | "blackfriday_2026" | 7 | Manual |
| Power user reward | 10 | "power_user" | 30 | Automated (see Feature 4) |
| Referral credit | 3 | "referral" | 30 | Automated (see Feature 3) |

### Files to modify

1. `lib/types.ts` — Add `bonusGenerations`, `bonusExpiry`, `bonusReason` to User
2. `lib/usage-admin.ts` — Update `checkUsageLimit` to add bonus to limit
3. `lib/plan-resolver.ts` — Update `getEffectivePlanLimits` to include bonus
4. New: `lib/admin-actions.ts` — Bonus granting utilities
5. New: `app/api/admin/bonus/route.ts` — Admin endpoint
6. `app/(dashboard)/dashboard/page.tsx` — Show bonus in usage widget

---

## 3. REFERRAL SYSTEM

**Priority:** Ship third. Depends on Feature 2 (bonus generations) being in place.

### How it works

Every user gets a referral code (their user ID or a short hash). When a new user signs up with a referral code, both users get bonus generations: referrer gets +3, referred user gets a free Pro trial (Feature 1). The referral is tracked for attribution.

### User document changes — `lib/types.ts`

Add to the `User` interface:

```typescript
referralCode?: string;           // Auto-generated on account creation
referredBy?: string;             // userId of referrer (set once, at signup)
referralCount?: number;          // How many users this person has referred
```

### Signup flow changes

On the signup page, accept an optional `ref` query parameter: `splitpost.io/signup?ref=abc123`

During account creation, if `ref` is present:
1. Look up the referrer by `referralCode`
2. Set `referredBy` on the new user
3. Grant the new user a Pro trial (Feature 1)
4. Grant the referrer +3 bonus generations with reason "referral" (Feature 2)
5. Increment the referrer's `referralCount`

### Referral code generation

On account creation, generate a short referral code. Options:
- Use first 8 chars of Firebase UID (simple, unique enough)
- Or generate a random 6-char alphanumeric code and store it

Store on the user document. Display in dashboard settings.

### UI — Dashboard settings

"Your referral link: splitpost.io/signup?ref=abc123"
Copy button.
"You have referred X users."

### Abuse prevention

- One referral credit per referred account (deduplicated by `referredBy`)
- Referred account must complete email verification before credits are granted
- Cap referral bonus at 10 referrals per month (30 bonus gens) to prevent farming
- Referrer and referred cannot share the same IP at time of signup (optional, adds complexity)

### Files to modify

1. `lib/types.ts` — Add referral fields to User
2. `app/(auth)/signup/page.tsx` — Accept `ref` query param, pass to account creation
3. `lib/db-admin.ts` or account creation logic — Set referral fields, grant credits
4. `app/(dashboard)/dashboard/settings/page.tsx` — Show referral link and count

---

## 4. POWER USER DETECTION AND REWARDS

**Priority:** Ship fourth. Depends on Feature 2 (bonus generations).

### How it works

A background check (run monthly or on each generation) detects users who have hit their generation cap 3 months in a row. These users get an automatic +10 bonus generation grant and an email nudging them toward the next tier.

### Detection logic — `lib/admin-actions.ts`

```typescript
export async function detectPowerUsers(): Promise<string[]> {
  const db = getAdminDb();
  // Query users where generationsUsed >= plan limit
  // for 3 consecutive billing periods
  // This requires storing a history field or checking generation timestamps
}
```

**Simpler approach for V1:** Add a `consecutiveCapHits` counter to the user document. Increment it during billing period reset (in `checkUsageLimit`) if `generationsUsed >= limit`. Reset to 0 if they did not hit the cap. When `consecutiveCapHits >= 3`, trigger the bonus and reset the counter.

### User document changes

```typescript
consecutiveCapHits?: number;     // Incremented at billing period reset if they hit cap
```

### In `checkUsageLimit` — billing period reset block

```typescript
if (daysSinceStart >= 30) {
  const hitCap = data.generationsUsed >= limit;
  const newHits = hitCap ? (data.consecutiveCapHits || 0) + 1 : 0;
  
  const updates: Record<string, unknown> = {
    generationsUsed: 0,
    billingPeriodStart: now.toISOString(),
    consecutiveCapHits: newHits,
  };

  // Auto-reward at 3 consecutive months
  if (newHits >= 3 && data.plan !== "free") {
    updates.bonusGenerations = FieldValue.increment(10);
    updates.bonusReason = "power_user";
    updates.bonusExpiry = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    updates.consecutiveCapHits = 0;  // Reset after reward
    // TODO: trigger email to user about the bonus + upgrade suggestion
  }

  transaction.update(userRef, updates);
  return { allowed: true, used: 0, limit };
}
```

### Email notification

When a power user reward is granted, send an email:

**Subject:** 10 bonus generations added to your account

You have hit your generation cap three months in a row. We added 10 bonus generations to your account for this billing period.

If you are consistently hitting your cap, the [next tier] gives you [X] generations per month for £[Y]/mo. You can upgrade any time from your dashboard.

(Email infrastructure: use ImprovMX forwarding for now, or integrate a transactional email service like Resend when ready.)

### Files to modify

1. `lib/types.ts` — Add `consecutiveCapHits` to User
2. `lib/usage-admin.ts` — Update billing period reset logic in `checkUsageLimit`
3. Email sending (deferred until email infrastructure is in place)

---

## 5. LAUNCH MONTH DOUBLE GENERATIONS

**Priority:** Run at launch. Uses Feature 2 infrastructure.

### How it works

During the first month after launch, all new paid subscribers get double their plan's generation cap as a bonus. Pro gets +15, Agency gets +40. Granted at the time of subscription creation (Stripe webhook).

### Implementation

In the Stripe webhook handler (`app/api/stripe/webhook/route.ts`), when processing a `checkout.session.completed` event that creates a new subscription:

```typescript
// After setting the user's plan:
const isLaunchMonth = new Date() < new Date("2026-05-15"); // Set your launch end date
if (isLaunchMonth) {
  const bonusCount = newPlan === "agency" ? 40 : 15;
  await grantBonusGenerations(userId, bonusCount, "launch_promo", 30);
}
```

That is the entire implementation. One conditional in the webhook handler, using the bonus system from Feature 2.

### Landing page callout

During launch month, add a banner or badge to the pricing cards:

"Launch month: double generations for your first month."

Remove the banner after the launch period ends.

---

## Implementation Order

| Order | Feature | Depends on | Estimated scope | API cost impact |
|-------|---------|-----------|-----------------|-----------------|
| 1 | Bonus generations (Feature 2) | Nothing | 1-2 hours | $0.07 per bonus gen granted |
| 2 | Launch month double gens (Feature 5) | Feature 2 | 30 minutes | Max $1.05 (Pro) / $2.80 (Agency) per user |
| 3 | Free Pro trial (Feature 1) | Feature 2 (for plan resolver) | 3-4 hours | Max $0.35 per trial user |
| 4 | Referral system (Feature 3) | Features 1 + 2 | 2-3 hours | $0.21 (referrer) + $0.35 (referred trial) |
| 5 | Power user detection (Feature 4) | Feature 2 | 1-2 hours | $0.70 per reward (10 bonus gens) |

**Total new Firestore fields on User document:** `trial`, `bonusGenerations`, `bonusExpiry`, `bonusReason`, `referralCode`, `referredBy`, `referralCount`, `consecutiveCapHits`

**Total new API routes:** `/api/trial/activate`, `/api/admin/bonus`

**Total new files:** `lib/plan-resolver.ts`, `lib/admin-actions.ts`, `app/api/trial/activate/route.ts`, `app/api/admin/bonus/route.ts`

---

## Cost Modelling

Worst-case promotional costs per month at 200 free users with promotions active:

| Promo | Users affected | Bonus gens granted | API cost |
|-------|---------------|-------------------|----------|
| Free trials (10% of free users try it) | 20 | 100 (20 × 5) | $7.00 |
| Launch month double (all paid) | 10 paid | 150 (Pro) + 80 (Agency) | $16.10 |
| Referrals (5 successful) | 10 (5 pairs) | 15 (referrers) + 25 (trials) | $2.80 |
| Power user rewards (2 users) | 2 | 20 | $1.40 |
| **Total** | | | **$27.30** |

Against projected MRR of £104+ at 2% conversion, this is a ~20% cost increase in the worst month (launch month with all promos active simultaneously). Margin stays above 70% even in this scenario. After launch month, ongoing promo costs drop to under $10/month.
