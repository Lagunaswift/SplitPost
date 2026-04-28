# SplitPost — Email Drip System Spec

Single spec covering the onboarding drip sequence, conditional branching,
and re-engagement sequence. Hand this to Claude Code as one document.

---

## 1. WHAT ALREADY EXISTS (do not rebuild)

- `lib/email.ts` — Resend client wrapper with `sendEmail()` and `canSendPromotional()`
- `emails/components/Layout.tsx` — Base branded layout with inline styles, design system tokens, optional promotional/unsubscribe footer
- `emails/Welcome.tsx` — Current welcome email (will be replaced by Drip 1)
- `app/api/auth/create-user/route.ts` — Signup handler, already fires welcome email as fire-and-forget
- Resend domain verified, API key in env vars, `hello@splitpost.io` as sender
- `james@splitpost.io` ImprovMX alias forwarding to inbox
- Design system tokens in Layout.tsx: NAVY `#1E2A3A`, CREAM `#FAF7F5`, ROSE `#C47A8A`, SAGE `#6B8F71`, BORDER `#E0D8CE`, font stacks

---

## 2. WHAT TO BUILD

### Phase 1: Onboarding drip (ship first)
1. Update `lib/email.ts` — add `scheduledAt`, `from` param, return message IDs, add cancel function
2. Create 5 drip email templates + 1 replacement template in `/emails`
3. Create `lib/drip.ts` — schedules full sequence at signup, stores message IDs
4. Update `app/api/auth/create-user/route.ts` — replace welcome email with drip scheduler
5. Update `lib/types.ts` — add `dripSequence` and `reengagement` fields to User
6. Add drip cancellation to Stripe webhook on plan upgrade
7. Add conditional Drip 4 branching to generate route

### Phase 2: Re-engagement (ship after 14+ days of Phase 1 running)
8. Create 3 re-engagement email templates
9. Create `app/api/cron/reengagement/route.ts` — daily cron
10. Add re-engagement cancellation to generate route and Stripe webhook
11. Update `vercel.json` — add cron entry
12. Create Firestore composite index

---

## 3. UPDATE `lib/email.ts`

Add `scheduledAt` and `from` parameters. Return message IDs for cancellation. Add cancel function. Export sender constants.

```typescript
export const DEFAULT_FROM = "SplitPost <hello@splitpost.io>";
export const DRIP_FROM = "James from SplitPost <james@splitpost.io>";

export async function sendEmail({
  to,
  subject,
  react,
  from,
  scheduledAt,
}: {
  to: string;
  subject: string;
  react: React.ReactElement;
  from?: string;
  scheduledAt?: string;
}): Promise<{ success: boolean; error?: string; messageId?: string }> {
  try {
    const { data, error } = await resend.emails.send({
      from: from ?? DEFAULT_FROM,
      to,
      subject,
      react,
      ...(scheduledAt ? { scheduledAt } : {}),
    });

    if (error) {
      console.error(JSON.stringify({
        level: "error",
        route: "email",
        code: "EMAIL.SEND_FAILED",
        message: error.message,
        to,
        subject,
        timestamp: new Date().toISOString(),
      }));
      return { success: false, error: error.message };
    }

    return { success: true, messageId: data?.id };
  } catch (err) {
    console.error(JSON.stringify({
      level: "error",
      route: "email",
      code: "EMAIL.EXCEPTION",
      message: err instanceof Error ? err.message : "unknown",
      to,
      subject,
      timestamp: new Date().toISOString(),
    }));
    return { success: false, error: "Failed to send email" };
  }
}

export async function cancelScheduledEmail(messageId: string): Promise<boolean> {
  try {
    await resend.emails.cancel(messageId);
    return true;
  } catch (err) {
    console.error(JSON.stringify({
      level: "error",
      route: "email",
      code: "EMAIL.CANCEL_FAILED",
      message: err instanceof Error ? err.message : "unknown",
      messageId,
      timestamp: new Date().toISOString(),
    }));
    return false;
  }
}
```

### Sender addresses

- Drip and re-engagement emails: `James from SplitPost <james@splitpost.io>` — uses existing ImprovMX alias, replies land in inbox
- Transactional emails (limit reached, trial expiry): `SplitPost <hello@splitpost.io>` — keep existing

---

## 4. USER DOCUMENT CHANGES — `lib/types.ts`

Add to the `User` interface:

```typescript
dripSequence?: {
  scheduledEmailIds: {
    drip1?: string;
    drip2?: string;
    drip3?: string;
    drip4?: string;
    drip5?: string;
  };
  scheduledAt: string;
  cancelledAt?: string;
  completedAt?: string;
  drip4Replaced?: boolean;
};

reengagement?: {
  sentAt: string;
  scheduledEmailIds: {
    reeng1?: string;
    reeng2?: string;
    reeng3?: string;
  };
  cancelledAt?: string;
};
```

Note: `scheduledEmailIds` is a keyed map, not an array. This allows conditional branching to target specific emails by drip number and bulk cancellation to iterate `Object.values()`.

---

## 5. EMAIL TEMPLATES

### File structure

```
/emails
  /components
    Layout.tsx              (existing, no changes)
  Welcome.tsx               (existing, replace content with Drip1)
  Drip1Welcome.tsx          (new)
  Drip2Problem.tsx          (new)
  Drip3Validator.tsx        (new)
  Drip4FreeTier.tsx         (new)
  Drip4FirstGen.tsx         (new — conditional replacement)
  Drip5Build.tsx            (new)
  Reeng1Friction.tsx        (new)
  Reeng2Speed.tsx           (new)
  Reeng3Direct.tsx          (new)
```

### Template design rules

- Minimal plain-text style: single column, no images, no multi-column layouts, no gradient buttons
- One CTA button per email maximum, using existing Button component from Layout.tsx
- Short paragraphs, 2-3 sentences each
- Personalised with `{name}` where available, fall back gracefully if empty
- All non-promotional (no unsubscribe link). Optional footer: "You're getting this because you signed up for SplitPost."
- First person voice throughout: "I" not "SplitPost", "I built" not "it was built"

### Subject line rules

- Lowercase first word (sentence case, not title case)
- 2-6 words maximum
- Drips 3 and 4 personalised with name prop
- No spam trigger words

### Template-specific design notes

**Drip 1:** Render the LinkedIn and Instagram example blocks in a visually distinct style: light background (`#F5F3F0`), left border in navy (`#1E2A3A`), body font at slightly smaller size. This separates "product output" from "email copy" without images.

**Drip 3:** Render the "before" block with rose-tinted background (`#F5E4E8`) and the "after" block with sage-tinted background (`#E3EFE5`).

---

### 5a. Drip 1: Welcome — `emails/Drip1Welcome.tsx`

**Subject:** `you're in`
**Preheader:** Here's what the output looks like.
**Send time:** Immediate

```
I wanted to show you what the output actually looks like before you
try it yourself.

I took a 600-word blog post about content strategy and ran it through
SplitPost for LinkedIn and Instagram. Here's what came back:

LinkedIn:

  "I published on four platforms for three months. Engagement was
  fine. The problem was voice. When I read the posts back to back,
  they sounded like four different people. The tools I'd been using
  were reformatting the same text, not rewriting it for each
  platform."

Instagram:

  "Three months of daily posting across four platforms. The
  engagement looked fine. The voice was a mess. None of it sounded
  like me. Turns out the tools were reformatting, not rewriting."

Same source. Different register. Both read like someone wrote them
for that platform, not like an AI shortened one and lengthened the
other.

You've got 3 free generations and 2 platforms. Paste something you've
already written and see what comes back.

[Button: Try your first generation → https://splitpost.io/dashboard]
```

---

### 5b. Drip 2: The problem — `emails/Drip2Problem.tsx`

**Subject:** `the part they skip`
**Preheader:** Generating content is the easy bit.
**Send time:** ~48 hours after signup, randomised offset

```
I built SplitPost because every repurposing tool I tried had the same
problem.

The first generation looked fine. By the third or fourth, the output
started drifting. "Here's what I learned" crept in. Sentences got
longer. The register flattened across platforms. My Instagram started
reading like my LinkedIn, and both started reading like ChatGPT.

The tools I tried treated this as a tone problem. Add a slider, pick
"professional" or "casual", hope for the best. That never worked,
because tone is subjective and models interpret it differently every
time.

So I built something that treats it as a constraint problem instead.
You define specific rules: phrases that are banned, sentence
structures that aren't yours, the exact register each platform should
hit. A validator enforces those rules on every generation. If a line
breaks a rule, it gets rewritten before you see the output.

If the output follows your actual rules, you don't need to edit it.
If it only sounds roughly like you, you do.

[Button: Try a generation → https://splitpost.io/dashboard]
```

---

### 5c. Drip 3: The validator — `emails/Drip3Validator.tsx`

**Subject:** `{name}, 2 violations caught` (falls back to `2 violations caught`)
**Preheader:** What the validator actually does to a generation.
**Send time:** ~96 hours after signup, randomised offset

```
I ran a generation with a few strict voice rules to show you what the
validator does. The profile had three banned phrases and a
no-rhetorical-questions rule.

The first pass produced this LinkedIn opening:

  "Ever wondered why your content falls flat? The truth is, most
  creators are playing a losing game."

The validator caught two violations. A rhetorical question in the
opener, and "game changer" later in the body. Here's what it rewrote
them to:

  "Most LinkedIn posts lose readers in the first line. The opening
  sounds like every other AI-generated post in the feed."

The rhetorical question became a direct statement. "Game changer"
became a specific claim. Two violations, zero in the final output.
I only saw the clean version.

This runs on every generation you do. Every output in the app includes
the full validator report: what was flagged, which rule it broke, and
the exact rewrite.

[Button: See it in action → https://splitpost.io/dashboard]
```

---

### 5d. Drip 4: Free tier — `emails/Drip4FreeTier.tsx`

**Subject:** `3 free generations` (personalised: `{name}, 3 free generations`)
**Preheader:** Here's what I'd do with the first one.
**Send time:** ~144 hours (6 days) after signup, randomised offset

```
You've got 3 generations this month. Here's what I'd do with the
first one.

Paste something you've already published and generate for a platform
you usually write manually. Compare the output against what you'd
write yourself. Check whether the voice rules held.

If the output needs corrections, that tells you something about the
rules you've set, not the tool. Tighten the rules, run another
generation, and see if the corrections disappear.

Three generations is enough to know whether the output matches your
voice without manual editing.

[Button: Run your first generation → https://splitpost.io/dashboard]
```

---

### 5e. Drip 5: The build — `emails/Drip5Build.tsx`

**Subject:** `6 weeks, no funding`
**Preheader:** Why I built this and what's coming next.
**Send time:** ~240 hours (10 days) after signup, randomised offset

```
I built SplitPost in 6 weeks. No team, no funding, no agency. The
entire product, from voice extraction to validation to carousel
rendering, ships from a single Next.js codebase on Vercel.

I built it because the alternatives didn't work for me. SocialBee
and Buffer handle scheduling but not voice. Jasper generates content
but drifts from instructions within a few outputs. Correcting
AI-generated content that's 80% right takes longer than writing from
scratch, because you're hunting for the 20% that's off instead of
building from zero.

My approach was different: enforce the rules structurally so
corrections aren't needed. If the validator catches a violation, you
never see it.

On the free plan you get 2 platforms per generation. Pro unlocks all
7 platforms, carousel rendering for Instagram (the tool builds the
slide images for you), and 15 generations per month. If you've been
hitting the free cap or want more platforms, that's what Pro is for.
£15/mo.

[Button: See Pro plan → https://splitpost.io/dashboard/settings]
```

---

### 5f. Drip 4B: First generation follow-up — `emails/Drip4FirstGen.tsx`

Replaces Drip 4 for users who've already generated (see section 9 for branching logic).

**Subject:** `{name}, what to try next` (falls back to `what to try next`)
**Preheader:** You've run your first generation. Here's what I'd try next.
**Send time:** Same time slot as Drip 4 would have occupied

**Props:** `name?: string`, `remaining: number` (generations left this month)

```
You've run your first generation. Here's what I'd try next.

Open the generation in your dashboard and check the validator report.
It shows every line the validator flagged, what rule it broke, and
how it was rewritten. A clean pass means your rules held. If you want
tighter control, add more specific constraints and regenerate the
same content to see what changes.

Try generating the same content for a different platform. The output
for Instagram should read differently from LinkedIn, not just shorter.
If the register feels the same across platforms, add platform-specific
rules to your voice profile.

You've got {remaining} generations left this month.

[Button: Open your generations → https://splitpost.io/dashboard]
```

---

### 5g. Re-engagement 1: Friction — `emails/Reeng1Friction.tsx`

**Subject:** `still have 3 free generations`
**Preheader:** No setup needed to test the output.
**Send time:** Immediate on cron trigger (day 14)

```
Your account still has 3 unused generations this month.

If you haven't tried it yet because setting up a voice profile felt
like too much work: you don't need one to start. The defaults generate
platform-native output without any custom rules. Voice profiles make
the output sound like you specifically, but the tool works without one.

Paste any blog post, article, or newsletter you've already written.
Pick two platforms. Hit generate. The whole thing takes under a minute.

[Button: Try it now → https://splitpost.io/dashboard]
```

---

### 5h. Re-engagement 2: Speed — `emails/Reeng2Speed.tsx`

**Subject:** `what 1 generation takes`
**Preheader:** 30 seconds of input, output for 2 platforms.
**Send time:** 72 hours after Reeng 1 (day 17)

```
I timed myself running a generation last week. Here's the full
process:

Pasted an 800-word blog post. Picked LinkedIn and Instagram. Hit
generate. Read the output. The whole thing took under 90 seconds.

The LinkedIn output read like a LinkedIn post. First-person hook,
three short paragraphs, CTA at the end. No hashtag spam, no "I'm
thrilled to announce".

The Instagram output read like an Instagram caption. Conversational
register, line breaks for readability, hashtags grouped at the end
instead of scattered through the text.

I didn't write a prompt. I didn't configure anything. I didn't copy
the output into a doc and edit it. It came back ready to post.

You've still got 3 free generations. One is enough to see whether
the output is usable.

[Button: Paste something and try → https://splitpost.io/dashboard]
```

---

### 5i. Re-engagement 3: Direct ask — `emails/Reeng3Direct.tsx`

**Subject:** `is something broken?`
**Preheader:** If something stopped you, I'd like to know.
**Send time:** 120 hours after Reeng 1 (day 19)

No CTA button. Reply-driven.

```
You signed up for SplitPost a few weeks ago and haven't run a
generation yet. I'm writing because I'd like to know if something
stopped you.

If the signup flow was confusing, if you couldn't figure out where
to start, if the landing page promised something the product didn't
deliver, that's useful feedback. Hit reply and tell me. This goes
to my inbox, not a support queue.

If the timing just wasn't right, no worries. Your account isn't
going anywhere.

James
```

---

## 6. DRIP SCHEDULER — `lib/drip.ts`

Schedules all 5 onboarding emails at signup. Called once from `create-user/route.ts`.

### Send time randomisation

| Email | Base delay | Random offset | Effective range |
|-------|-----------|---------------|-----------------|
| Drip 1 | 0 (immediate) | None | Immediate |
| Drip 2 | 48h | +0 to +6h | 48-54h |
| Drip 3 | 96h | +0 to +6h | 96-102h |
| Drip 4 | 144h | +0 to +6h | 144-150h |
| Drip 5 | 240h | +0 to +8h | 240-248h |

All within Resend's 30-day scheduling limit.

```typescript
import { sendEmail, DRIP_FROM } from "@/lib/email";
import { getAdminDb } from "@/lib/firebase-admin";
import { Drip1Welcome } from "@/emails/Drip1Welcome";
import { Drip2Problem } from "@/emails/Drip2Problem";
import { Drip3Validator } from "@/emails/Drip3Validator";
import { Drip4FreeTier } from "@/emails/Drip4FreeTier";
import { Drip5Build } from "@/emails/Drip5Build";

interface DripConfig {
  key: string; // drip1, drip2, etc.
  component: (props: { name?: string }) => React.ReactElement;
  subject: string | ((name?: string) => string);
  preheader: string;
  baseDelayHours: number;
  randomOffsetHours: number;
}

const DRIP_SEQUENCE: DripConfig[] = [
  {
    key: "drip1",
    component: Drip1Welcome,
    subject: "you're in",
    preheader: "Here's what the output looks like.",
    baseDelayHours: 0,
    randomOffsetHours: 0,
  },
  {
    key: "drip2",
    component: Drip2Problem,
    subject: "the part they skip",
    preheader: "Generating content is the easy bit.",
    baseDelayHours: 48,
    randomOffsetHours: 6,
  },
  {
    key: "drip3",
    component: Drip3Validator,
    subject: (name?: string) =>
      name ? `${name}, 2 violations caught` : "2 violations caught",
    preheader: "What the validator actually does to a generation.",
    baseDelayHours: 96,
    randomOffsetHours: 6,
  },
  {
    key: "drip4",
    component: Drip4FreeTier,
    subject: (name?: string) =>
      name ? `${name}, 3 free generations` : "3 free generations",
    preheader: "Here's what I'd do with the first one.",
    baseDelayHours: 144,
    randomOffsetHours: 6,
  },
  {
    key: "drip5",
    component: Drip5Build,
    subject: "6 weeks, no funding",
    preheader: "Why I built this and what's coming next.",
    baseDelayHours: 240,
    randomOffsetHours: 8,
  },
];

function getScheduledAt(baseDelayHours: number, randomOffsetHours: number): string | undefined {
  if (baseDelayHours === 0 && randomOffsetHours === 0) return undefined;
  const offsetMs =
    (baseDelayHours + Math.floor(Math.random() * randomOffsetHours)) * 60 * 60 * 1000;
  return new Date(Date.now() + offsetMs).toISOString();
}

export async function scheduleDripSequence(
  userId: string,
  email: string,
  name?: string
): Promise<void> {
  const messageIds: Record<string, string> = {};

  for (const drip of DRIP_SEQUENCE) {
    const subject =
      typeof drip.subject === "function" ? drip.subject(name) : drip.subject;
    const scheduledAt = getScheduledAt(drip.baseDelayHours, drip.randomOffsetHours);

    const result = await sendEmail({
      to: email,
      subject,
      react: drip.component({ name }),
      from: DRIP_FROM,
      scheduledAt,
    });

    if (result.messageId) {
      messageIds[drip.key] = result.messageId;
    }
  }

  if (Object.keys(messageIds).length > 0) {
    try {
      const db = getAdminDb();
      await db.collection("users").doc(userId).update({
        "dripSequence.scheduledEmailIds": messageIds,
        "dripSequence.scheduledAt": new Date().toISOString(),
      });
    } catch (err) {
      console.error(JSON.stringify({
        level: "error",
        route: "drip",
        code: "DRIP.STORE_IDS_FAILED",
        message: err instanceof Error ? err.message : "unknown",
        userId,
        timestamp: new Date().toISOString(),
      }));
    }
  }
}
```

Call as fire-and-forget from signup:

```typescript
scheduleDripSequence(userId, email, name).catch((err) => {
  logError("auth/create-user", "DRIP.SCHEDULE_FAILED", err, { userId });
});
```

---

## 7. UPDATE `app/api/auth/create-user/route.ts`

Replace the existing welcome email block:

```typescript
// REMOVE THIS:
try {
  const { sendEmail } = await import("@/lib/email");
  const { WelcomeEmail } = await import("@/emails/Welcome");
  sendEmail({
    to: email,
    subject: "Your SplitPost account is ready",
    react: WelcomeEmail({ name: name ?? undefined }),
  });
} catch (err) {
  logError("auth/create-user", "EMAIL.WELCOME_FAILED", err, { userId });
}

// REPLACE WITH:
try {
  const { scheduleDripSequence } = await import("@/lib/drip");
  scheduleDripSequence(userId, email, name ?? undefined).catch((err) => {
    logError("auth/create-user", "DRIP.SCHEDULE_FAILED", err, { userId });
  });
} catch (err) {
  logError("auth/create-user", "DRIP.IMPORT_FAILED", err, { userId });
}
```

---

## 8. CANCEL DRIP ON PLAN UPGRADE — Stripe webhook

When a user upgrades via Stripe, cancel all remaining scheduled drip and re-engagement emails. Add to the handler for `checkout.session.completed` or `customer.subscription.created`, after updating the user's plan:

```typescript
import { cancelScheduledEmail } from "@/lib/email";

const userData = (await db.collection("users").doc(userId).get()).data();

// Cancel onboarding drip
if (userData?.dripSequence?.scheduledEmailIds) {
  const ids = Object.values(userData.dripSequence.scheduledEmailIds);
  await Promise.allSettled(ids.map((id: string) => cancelScheduledEmail(id)));
  await db.collection("users").doc(userId).update({
    "dripSequence.cancelledAt": new Date().toISOString(),
    "dripSequence.scheduledEmailIds": {},
  });
}

// Cancel re-engagement if active
if (userData?.reengagement?.scheduledEmailIds && !userData?.reengagement?.cancelledAt) {
  const reengIds = Object.values(userData.reengagement.scheduledEmailIds);
  await Promise.allSettled(reengIds.map((id: string) => cancelScheduledEmail(id)));
  await db.collection("users").doc(userId).update({
    "reengagement.cancelledAt": new Date().toISOString(),
  });
}
```

Use `Promise.allSettled` not `Promise.all`. If one cancellation fails (already sent), don't block the others. Resend silently succeeds on cancel of already-sent emails.

---

## 9. CONDITIONAL BRANCHING — Drip 4 replacement on first generation

### Problem

All 5 drip emails are scheduled upfront. If a user generates on day 3, they still get Drip 4 on day 6 telling them to "try your first generation". Only Drip 4 needs branching. The other 4 emails are content-driven and stay relevant regardless of user activity.

### Which emails need branching

| Drip | Skip if user has generated? | Reason |
|------|---------------------------|--------|
| 1 | No | Always relevant |
| 2 | No | Still relevant post-generation |
| 3 | No | More relevant after they've seen output |
| 4 | Yes | Irrelevant if they already have |
| 5 | No | Always relevant |

### Integration: `app/api/generate/route.ts`

Add after `incrementUsage`, wrapped entirely in try/catch. Fire-and-forget. A failure here must not break the generation flow.

```typescript
// Conditional drip branching + re-engagement cancellation
try {
  const userData = (await db.collection("users").doc(userId).get()).data();

  // Cancel Drip 4 and send replacement on first generation
  if (
    userData?.dripSequence?.scheduledEmailIds?.drip4 &&
    !userData?.dripSequence?.drip4Replaced &&
    userData?.generationsUsed === 1
  ) {
    const { cancelScheduledEmail, sendEmail, DRIP_FROM } = await import("@/lib/email");
    await cancelScheduledEmail(userData.dripSequence.scheduledEmailIds.drip4);

    // Schedule replacement at roughly the same time slot
    const signupTime = new Date(userData.dripSequence.scheduledAt).getTime();
    const replacementTime = signupTime + (144 + Math.floor(Math.random() * 6)) * 60 * 60 * 1000;
    const now = Date.now();

    if (replacementTime > now) {
      const { Drip4FirstGen } = await import("@/emails/Drip4FirstGen");
      const usage = await checkUsageLimit(userId);
      await sendEmail({
        to: userData.email,
        subject: userData.name ? `${userData.name}, what to try next` : "what to try next",
        react: Drip4FirstGen({
          name: userData.name,
          remaining: usage.limit - usage.used,
        }),
        from: DRIP_FROM,
        scheduledAt: new Date(replacementTime).toISOString(),
      });
    }

    await db.collection("users").doc(userId).update({
      "dripSequence.drip4Replaced": true,
    });
  }

  // Cancel re-engagement emails if they exist
  if (userData?.reengagement?.scheduledEmailIds && !userData?.reengagement?.cancelledAt) {
    const { cancelScheduledEmail } = await import("@/lib/email");
    const ids = Object.values(userData.reengagement.scheduledEmailIds);
    await Promise.allSettled(ids.map((id: string) => cancelScheduledEmail(id)));
    await db.collection("users").doc(userId).update({
      "reengagement.cancelledAt": new Date().toISOString(),
    });
  }
} catch (err) {
  logError("generate", "DRIP.BRANCH_FAILED", err, { userId });
}
```

### Edge cases

**User generates on day 7+** (after Drip 4 already sent): The cancel call silently succeeds. `drip4Replaced` flag prevents the replacement from sending. No harm.

**User upgrades then generates:** Stripe webhook already cleared all IDs. The branching block finds no `drip4` ID and skips. No harm.

---

## 10. RE-ENGAGEMENT CRON — `app/api/cron/reengagement/route.ts`

### Trigger

Vercel Cron, daily at 10 AM UTC. Queries Firestore for users matching all of:

- `createdAt` 14+ days ago
- `generationsUsed === 0`
- `plan === "free"`
- `reengagement.sentAt` not set
- `dripSequence.cancelledAt` not set (user didn't upgrade via drip)

### Send timing

| Email | Delay from trigger |
|-------|--------------------|
| Reeng 1 | Immediate |
| Reeng 2 | 72 hours (day 17) |
| Reeng 3 | 120 hours (day 19) |

```typescript
import { NextRequest } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { sendEmail, DRIP_FROM } from "@/lib/email";
import { Reeng1Friction } from "@/emails/Reeng1Friction";
import { Reeng2Speed } from "@/emails/Reeng2Speed";
import { Reeng3Direct } from "@/emails/Reeng3Direct";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorised", { status: 401 });
  }

  const db = getAdminDb();
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();

  const snapshot = await db
    .collection("users")
    .where("plan", "==", "free")
    .where("generationsUsed", "==", 0)
    .where("createdAt", "<=", fourteenDaysAgo)
    .limit(50)
    .get();

  let sent = 0;
  let skipped = 0;

  for (const doc of snapshot.docs) {
    const data = doc.data();

    if (data.reengagement?.sentAt || data.dripSequence?.cancelledAt) {
      skipped++;
      continue;
    }

    const messageIds: Record<string, string> = {};

    const r1 = await sendEmail({
      to: data.email,
      subject: "still have 3 free generations",
      react: Reeng1Friction({ name: data.name }),
      from: DRIP_FROM,
    });
    if (r1.messageId) messageIds.reeng1 = r1.messageId;

    const r2 = await sendEmail({
      to: data.email,
      subject: "what 1 generation takes",
      react: Reeng2Speed(),
      from: DRIP_FROM,
      scheduledAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    });
    if (r2.messageId) messageIds.reeng2 = r2.messageId;

    const r3 = await sendEmail({
      to: data.email,
      subject: "is something broken?",
      react: Reeng3Direct({ name: data.name }),
      from: DRIP_FROM,
      scheduledAt: new Date(Date.now() + 120 * 60 * 60 * 1000).toISOString(),
    });
    if (r3.messageId) messageIds.reeng3 = r3.messageId;

    await db.collection("users").doc(doc.id).update({
      "reengagement.sentAt": new Date().toISOString(),
      "reengagement.scheduledEmailIds": messageIds,
    });

    sent++;
  }

  return Response.json({ sent, skipped, total: snapshot.size });
}
```

### Vercel cron config — `vercel.json`

```json
{
  "crons": [
    {
      "path": "/api/cron/trial-expiry",
      "schedule": "0 9 * * *"
    },
    {
      "path": "/api/cron/reengagement",
      "schedule": "0 10 * * *"
    }
  ]
}
```

### Firestore composite index

Required for the cron query. Create in Firestore console or `firestore.indexes.json`:

```json
{
  "collectionGroup": "users",
  "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "plan", "order": "ASCENDING" },
    { "fieldPath": "generationsUsed", "order": "ASCENDING" },
    { "fieldPath": "createdAt", "order": "ASCENDING" }
  ]
}
```

Alternatively, Firestore auto-suggests the index URL in the error on first run. Click to create.

### Batch processing

50 users per run = 150 Resend API calls max. Comfortable within Vercel Pro's 60-second timeout and Resend rate limits.

---

## 11. EMAIL CLASSIFICATION

| Email | Type | Unsubscribe | From address |
|-------|------|-------------|-------------|
| Drip 1: Welcome | Onboarding | No | james@splitpost.io |
| Drip 2: Problem | Onboarding | No | james@splitpost.io |
| Drip 3: Validator | Onboarding | No | james@splitpost.io |
| Drip 4: Free tier | Onboarding | No | james@splitpost.io |
| Drip 4B: First gen | Onboarding | No | james@splitpost.io |
| Drip 5: Build | Onboarding | No | james@splitpost.io |
| Reeng 1: Friction | Onboarding | No | james@splitpost.io |
| Reeng 2: Speed | Onboarding | No | james@splitpost.io |
| Reeng 3: Direct | Onboarding | No | james@splitpost.io |
| Limit Reached | Transactional | No | hello@splitpost.io |
| Trial Activated | Transactional | No | hello@splitpost.io |
| Trial Expiring | Transactional | No | hello@splitpost.io |
| Bonus Granted | Promotional | Yes | hello@splitpost.io |

---

## 12. SHIP ORDER

1. **Phase 1: Onboarding drip with branching** — Ship together. The map-based `scheduledEmailIds` schema should be in place from the start, not migrated later. Includes: `lib/email.ts` updates, `lib/types.ts`, `lib/drip.ts`, all 6 drip templates (Drip1-5 + Drip4B), `create-user` route change, Stripe webhook cancellation, generate route branching.

2. **Phase 2: Re-engagement** — Ship after Phase 1 has run for 14+ days. You need at least one cohort of day-14 inactive users to test against. Includes: 3 re-engagement templates, cron route, `vercel.json` cron entry, Firestore index, re-engagement cancellation in generate route and Stripe webhook.

---

## 13. ALL FILES

### Files to create

1. `emails/Drip1Welcome.tsx`
2. `emails/Drip2Problem.tsx`
3. `emails/Drip3Validator.tsx`
4. `emails/Drip4FreeTier.tsx`
5. `emails/Drip4FirstGen.tsx`
6. `emails/Drip5Build.tsx`
7. `emails/Reeng1Friction.tsx` (Phase 2)
8. `emails/Reeng2Speed.tsx` (Phase 2)
9. `emails/Reeng3Direct.tsx` (Phase 2)
10. `lib/drip.ts`
11. `app/api/cron/reengagement/route.ts` (Phase 2)

### Files to modify

1. `lib/email.ts` — Add `scheduledAt`, `from` params, return `messageId`, add `cancelScheduledEmail()`, export `DEFAULT_FROM` and `DRIP_FROM` constants
2. `lib/types.ts` — Add `dripSequence` and `reengagement` to User interface
3. `app/api/auth/create-user/route.ts` — Replace welcome email with `scheduleDripSequence()` call
4. Stripe webhook handler — Add drip + re-engagement cancellation on upgrade
5. `app/api/generate/route.ts` — Add Drip 4 branching + re-engagement cancellation after `incrementUsage`
6. `vercel.json` — Add re-engagement cron entry (Phase 2)
7. `firestore.indexes.json` — Add composite index for re-engagement query (Phase 2)

### Files not to modify

- `emails/components/Layout.tsx` — Reuse as-is
- `.env.local` — No new env vars
- DNS/Resend config — Already set up
- Other existing email templates (LimitReached, TrialActivated, etc.)

---

## 14. TESTING

### Local template preview

```bash
npx react-email dev --dir emails
```

Opens localhost:3030. Check each template renders with and without name prop.

### Send testing

Use Resend test addresses: `delivered@resend.dev`, `bounced@resend.dev`. Check:

1. Drip 1 arrives immediately
2. Drip 2-5 show as "Scheduled" in Resend dashboard with correct timestamps
3. Sender shows as "James from SplitPost" with `james@splitpost.io`
4. Emails land in Gmail Primary tab, not Promotions
5. Subject lines render correctly with and without name personalisation
6. CTA button links resolve to correct dashboard URLs
7. Drip 1 example blocks render with distinct background styling
8. Drip 3 before/after blocks render with rose/sage backgrounds

### Cancellation testing

1. Create test account (triggers drip sequence)
2. Verify 5 emails scheduled in Resend dashboard
3. Simulate Stripe upgrade event
4. Verify remaining emails cancelled in Resend dashboard
5. Verify `dripSequence.cancelledAt` set and `scheduledEmailIds` cleared

### Branching testing

1. Create test account
2. Trigger a generation (first generation, `generationsUsed === 1`)
3. Verify Drip 4 cancelled in Resend dashboard
4. Verify Drip 4B scheduled at correct time slot
5. Verify `drip4Replaced` set to true on user doc

### Re-engagement testing (Phase 2)

1. Create test user with `createdAt` set to 15 days ago, `generationsUsed: 0`, `plan: "free"`
2. Hit `/api/cron/reengagement` with correct `CRON_SECRET`
3. Verify Reeng 1 sent immediately, Reeng 2 and 3 scheduled
4. Trigger a generation for that user
5. Verify remaining re-engagement emails cancelled

---

## 15. COST

Phase 1: 5 emails per signup + occasional Drip 4B replacements. At 100 signups/month = ~500 emails.
Phase 2: 3 emails per inactive user. At 50 inactive per month = ~150 emails.
Total: ~650 emails/month at 100 signups. Resend free tier is 3,000/month.

---

## 16. SUCCESS METRICS

**Onboarding drip:**
- Open rates by email (track in Resend dashboard). Industry average for SaaS onboarding is ~22%. Target 30%+ with personalised subjects and personal sender.
- Click-through on CTA buttons (track via Resend or PostHog UTM params on button URLs).
- Conversion from free to first generation within 10 days.

**Conditional branching:**
- PostHog event `drip4.replaced` when replacement fires. Compare click rate on Drip 4 vs Drip 4B over 30 days.

**Re-engagement:**
- Primary: percentage of re-engaged users who generate within 7 days of receiving the sequence.
- Secondary: reply rate on Reeng 3. Even 2-3 replies per month is valuable qualitative feedback.
- Baseline: current rate of day-14 inactive users who eventually generate (close to zero without intervention).

---

## 17. VOICE AUDIT

All 9 email templates verified against SplitPost voice rules and anti-slop standards:

- No em dashes
- No rhetorical questions (Drip 3 "before" block is a quoted violation example, not the email itself)
- No exclamation marks
- No emoji
- Contractions throughout
- British English spelling and punctuation (comma/period outside closing quote on fragments)
- No banned vocab
- No parallel aphoristic structures
- No performative humility
- No "worth noting/flagging"
- Zero hedges per email
- First person throughout ("I built", "I ran", "I'd try")
- No lines suggesting the product might fail or create more work
- Anti-slop clean: no banned filler, no correctio, no dramatic stack, no exhaustive triple, no throat-clears
