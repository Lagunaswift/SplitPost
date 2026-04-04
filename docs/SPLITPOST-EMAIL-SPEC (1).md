# SplitPost — Email System Implementation Spec

## Overview

Transactional email via Resend, branded to match SplitPost's design system. React Email templates as components in the codebase.

## Already done (do not repeat)

- Resend account created
- `splitpost.io` domain verified in Resend (DKIM, SPF, MX records added in Vercel DNS)
- `RESEND_API_KEY` added to `.env.local`
- Add `RESEND_API_KEY` to Vercel environment variables before deploying (Settings > Environment Variables, all environments)

## What to build

1. Install `resend` and `@react-email/components` packages
2. Create `lib/email.ts` — Resend client wrapper
3. Create branded email templates in `/emails` directory
4. Wire up email sends to existing actions (signup, limit reached)
5. Prepare integration points for future promo features (bonus grants, trials)

### Design system reference for email templates

- Background: #FAF7F5 (cream)
- Card: #FFFFFF with #E0D8CE border, 12px radius
- Heading font: DM Serif Display (import from Google Fonts, fallback Georgia)
- Body font: Outfit (import from Google Fonts, fallback Segoe UI/Helvetica/Arial)
- Mono font: JetBrains Mono (fallback Courier New)
- Text colour: #1E2A3A (navy)
- Subtle text: #5E6D82 (navy-faint)
- Hint text: #8E9BAE (navy-hint)
- Primary accent: #C47A8A (dusty rose)
- Secondary accent: #6B8F71 (sage)
- CTA button: #1E2A3A background, white text, 24px border-radius
- Badge: sage (#E3EFE5 bg, #6B8F71 text) or rose (#F5E4E8 bg, #C47A8A text)
- Send from: `SplitPost <hello@splitpost.io>`

All styles must be inline. Email clients strip `<style>` tags and class-based CSS.

---

## 1. EMAIL CLIENT

### `lib/email.ts`

```typescript
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendEmail({
  to,
  subject,
  react,
}: {
  to: string;
  subject: string;
  react: React.ReactElement;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await resend.emails.send({
      from: "SplitPost <hello@splitpost.io>",
      to,
      subject,
      react,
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

    return { success: true };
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
```

Fire-and-forget pattern: call `sendEmail` without awaiting in non-critical paths (bonus grants, nudges). Await only for critical emails (trial activation confirmation).

---

## 2. BASE EMAIL LAYOUT

### `emails/components/Layout.tsx`

All emails share this wrapper. Matches SplitPost's design system using inline styles (email clients strip `<style>` tags and class-based CSS).

```tsx
import {
  Body,
  Container,
  Head,
  Html,
  Preview,
  Section,
  Text,
  Link,
  Hr,
  Img,
} from "@react-email/components";

// ── Brand tokens (inline, not CSS vars — email clients don't support them) ──
const NAVY = "#1E2A3A";
const NAVY_FAINT = "#5E6D82";
const NAVY_HINT = "#8E9BAE";
const ROSE = "#C47A8A";
const SAGE = "#6B8F71";
const CREAM = "#FAF7F5";
const BORDER = "#E0D8CE";

// ── Font stack (web fonts unreliable in email, fallback to system) ──
const FONT_DISPLAY = "'Georgia', serif";
const FONT_BODY = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const FONT_MONO = "'Courier New', monospace";

interface LayoutProps {
  preview: string;
  children: React.ReactNode;
  promotional?: boolean;  // If true, shows unsubscribe link in footer
  userId?: string;        // Needed for unsubscribe URL
}

export function Layout({ preview, children, promotional, userId }: LayoutProps) {
  return (
    <Html>
      <Head>
        {/* Import DM Serif Display + Outfit — works in Apple Mail, Gmail app, some webmail */}
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Outfit:wght@300;400;500&display=swap"
          rel="stylesheet"
        />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{
        backgroundColor: CREAM,
        fontFamily: "'Outfit', " + FONT_BODY,
        margin: 0,
        padding: 0,
      }}>
        <Container style={{
          maxWidth: "560px",
          margin: "0 auto",
          padding: "40px 24px",
        }}>
          {/* ── Header: Logo text ── */}
          <Text style={{
            fontFamily: "'DM Serif Display', " + FONT_DISPLAY,
            fontSize: "22px",
            color: NAVY,
            margin: "0 0 32px 0",
            padding: 0,
          }}>
            SplitPost
          </Text>

          {/* ── Content ── */}
          <Section style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            border: `1px solid ${BORDER}`,
            padding: "32px 28px",
          }}>
            {children}
          </Section>

          {/* ── Footer ── */}
          <Section style={{ marginTop: "32px", textAlign: "center" as const }}>
            <Text style={{
              fontFamily: FONT_MONO,
              fontSize: "10px",
              letterSpacing: "1.5px",
              textTransform: "uppercase" as const,
              color: NAVY_HINT,
              margin: "0 0 8px 0",
            }}>
              splitpost.io
            </Text>
            <Text style={{
              fontSize: "12px",
              color: NAVY_HINT,
              margin: 0,
              lineHeight: "18px",
            }}>
              You received this because you have a SplitPost account.
              <br />
              <Link href="https://splitpost.io/dashboard/settings" style={{ color: ROSE, textDecoration: "underline" }}>
                Manage your account
              </Link>
              {promotional && userId && (
                <>
                  {" · "}
                  <Link href={`https://splitpost.io/api/email/unsubscribe?uid=${userId}&type=promotions`} style={{ color: NAVY_HINT, textDecoration: "underline" }}>
                    Unsubscribe from promotional emails
                  </Link>
                </>
              )}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// ── Reusable styled components ──

export function Heading({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{
      fontFamily: "'DM Serif Display', " + FONT_DISPLAY,
      fontSize: "24px",
      color: NAVY,
      margin: "0 0 16px 0",
      lineHeight: "30px",
    }}>
      {children}
    </Text>
  );
}

export function Paragraph({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{
      fontSize: "15px",
      color: NAVY,
      lineHeight: "24px",
      margin: "0 0 16px 0",
      fontWeight: 300,
    }}>
      {children}
    </Text>
  );
}

export function Subtle({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{
      fontSize: "13px",
      color: NAVY_FAINT,
      lineHeight: "20px",
      margin: "0 0 16px 0",
    }}>
      {children}
    </Text>
  );
}

export function Button({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} style={{
      display: "inline-block",
      backgroundColor: NAVY,
      color: "#FFFFFF",
      padding: "12px 28px",
      borderRadius: "24px",
      fontSize: "14px",
      fontWeight: 500,
      textDecoration: "none",
      textAlign: "center" as const,
      marginTop: "8px",
      marginBottom: "8px",
    }}>
      {children}
    </Link>
  );
}

export function Badge({ children, color = SAGE }: { children: React.ReactNode; color?: string }) {
  const bgMap: Record<string, string> = {
    [SAGE]: "#E3EFE5",
    [ROSE]: "#F5E4E8",
  };
  return (
    <Text style={{
      display: "inline-block",
      backgroundColor: bgMap[color] || "#E3EFE5",
      color: color,
      fontFamily: FONT_MONO,
      fontSize: "11px",
      fontWeight: 500,
      letterSpacing: "0.5px",
      padding: "4px 12px",
      borderRadius: "12px",
      margin: "0 0 16px 0",
    }}>
      {children}
    </Text>
  );
}

export function Divider() {
  return <Hr style={{ borderColor: BORDER, margin: "24px 0" }} />;
}

export { NAVY, NAVY_FAINT, NAVY_HINT, ROSE, SAGE, CREAM, BORDER, FONT_DISPLAY, FONT_BODY, FONT_MONO };
```

---

## 3. EMAIL TEMPLATES

### 4a. Welcome — `emails/Welcome.tsx`

Sent on account creation.

```tsx
import { Layout, Heading, Paragraph, Button, Badge } from "./components/Layout";

interface WelcomeEmailProps {
  name?: string;
}

export function WelcomeEmail({ name }: WelcomeEmailProps) {
  return (
    <Layout preview="Your SplitPost account is ready">
      <Heading>{name ? `Welcome, ${name}` : "Welcome to SplitPost"}</Heading>
      <Paragraph>
        Your account is set up. You have 3 free generations to test the two-pass
        system with your own content and voice rules.
      </Paragraph>
      <Paragraph>
        Create a project, define your voice constraints, paste your content, and
        generate. The validation pass enforces your rules on every line.
      </Paragraph>
      <Button href="https://splitpost.io/dashboard">Go to your dashboard</Button>
    </Layout>
  );
}

export default WelcomeEmail;
```

**Subject:** Your SplitPost account is ready
**Trigger:** Account creation (in signup flow, fire-and-forget)

### 4b. Bonus Generations — `emails/BonusGranted.tsx`

Sent when bonus gens are granted (holiday, power user, referral).

```tsx
import { Layout, Heading, Paragraph, Button, Badge, Subtle } from "./components/Layout";

interface BonusGrantedEmailProps {
  name?: string;
  userId: string;
  count: number;
  reason: string;
  expiryDate?: string;
}

export function BonusGrantedEmail({ name, userId, count, reason, expiryDate }: BonusGrantedEmailProps) {
  const reasonText: Record<string, string> = {
    holiday_christmas: "Happy holidays from SplitPost.",
    blackfriday: "Black Friday bonus.",
    launch_promo: "Thank you for being an early subscriber.",
    power_user: "You hit your generation cap three months in a row.",
    referral: "Someone signed up with your referral link.",
  };

  return (
    <Layout preview={`+${count} bonus generations added`} promotional={true} userId={userId}>
      <Badge>+{count} generations</Badge>
      <Heading>{count} bonus generations added</Heading>
      <Paragraph>
        {reasonText[reason] || "We added bonus generations to your account."}
      </Paragraph>
      <Paragraph>
        {name ? `${name}, you` : "You"} now have {count} extra generations on top of
        your plan limit this month.
        {expiryDate ? ` They expire on ${expiryDate}.` : ""}
      </Paragraph>
      <Button href="https://splitpost.io/dashboard">Generate now</Button>
    </Layout>
  );
}

export default BonusGrantedEmail;
```

**Subject:** +{count} bonus generations added to your account
**Trigger:** `grantBonusGenerations()` in `lib/admin-actions.ts`

### 4c. Trial Activated — `emails/TrialActivated.tsx`

```tsx
import { Layout, Heading, Paragraph, Button, Subtle, Divider } from "./components/Layout";

interface TrialActivatedEmailProps {
  name?: string;
  expiresAt: string;
}

export function TrialActivatedEmail({ name, expiresAt }: TrialActivatedEmailProps) {
  return (
    <Layout preview="Your 7-day Pro trial is active">
      <Heading>Pro trial activated</Heading>
      <Paragraph>
        {name ? `${name}, you` : "You"} now have full Pro access for 7 days. That
        includes all platforms, carousel rendering, emotional triggers, and ad copy
        generation for Meta and Google Search.
      </Paragraph>
      <Paragraph>
        You have 5 generations during the trial. Your trial ends on {expiresAt}.
      </Paragraph>
      <Button href="https://splitpost.io/dashboard">Start generating</Button>
      <Divider />
      <Subtle>
        After the trial, your account reverts to the free plan. Upgrade any time
        from your dashboard to keep Pro features.
      </Subtle>
    </Layout>
  );
}

export default TrialActivatedEmail;
```

**Subject:** Your 7-day Pro trial is active
**Trigger:** `/api/trial/activate` route

### 4d. Trial Expiring — `emails/TrialExpiring.tsx`

```tsx
import { Layout, Heading, Paragraph, Button, Badge, Subtle } from "./components/Layout";
import { ROSE } from "./components/Layout";

interface TrialExpiringEmailProps {
  name?: string;
  generationsUsed: number;
  generationsCap: number;
}

export function TrialExpiringEmail({ name, generationsUsed, generationsCap }: TrialExpiringEmailProps) {
  return (
    <Layout preview="Your Pro trial ends tomorrow">
      <Badge color={ROSE}>Trial ends tomorrow</Badge>
      <Heading>Your Pro trial expires in 24 hours</Heading>
      <Paragraph>
        {name ? `${name}, you` : "You"} used {generationsUsed} of {generationsCap} trial
        generations. After tomorrow, your account reverts to the free plan (3 generations,
        2 platforms, 3 pillars).
      </Paragraph>
      <Paragraph>
        Upgrade to Pro to keep all platforms, carousel rendering, and 15 generations
        per month.
      </Paragraph>
      <Button href="https://splitpost.io/dashboard/settings">Upgrade to Pro</Button>
    </Layout>
  );
}

export default TrialExpiringEmail;
```

**Subject:** Your Pro trial ends tomorrow
**Trigger:** Scheduled check or cron — query users where `trial.expiresAt` is within 24 hours and `trial.converted` is false

### 4e. Generation Limit Hit — `emails/LimitReached.tsx`

```tsx
import { Layout, Heading, Paragraph, Button, Subtle } from "./components/Layout";

interface LimitReachedEmailProps {
  name?: string;
  plan: "free" | "pro" | "agency";
  used: number;
  limit: number;
}

export function LimitReachedEmail({ name, plan, used, limit }: LimitReachedEmailProps) {
  const upgradeTarget = plan === "free" ? "Pro" : "Agency";
  const upgradePrice = plan === "free" ? "15" : "59";

  return (
    <Layout preview={`You've used all ${limit} generations this month`}>
      <Heading>Generation limit reached</Heading>
      <Paragraph>
        {name ? `${name}, you` : "You"} used all {limit} generations this month on
        the {plan.charAt(0).toUpperCase() + plan.slice(1)} plan.
      </Paragraph>
      <Paragraph>
        Your generations reset at the start of your next billing period.
        {plan !== "agency" ? ` Or upgrade to ${upgradeTarget} for more.` : ""}
      </Paragraph>
      {plan !== "agency" && (
        <Button href="https://splitpost.io/dashboard/settings">
          Upgrade to {upgradeTarget} — £{upgradePrice}/mo
        </Button>
      )}
    </Layout>
  );
}

export default LimitReachedEmail;
```

**Subject:** You've used all your generations this month
**Trigger:** In `checkUsageLimit` when `used >= limit` and this is the first time this period (add a `limitReachedEmailSent` flag to prevent repeat sends)

---

## 4. INTEGRATION POINTS

### Account creation — welcome email

In signup flow (wherever `createUser` is called):

```typescript
import { sendEmail } from "@/lib/email";
import { WelcomeEmail } from "@/emails/Welcome";

// Fire and forget — don't block signup on email delivery
sendEmail({
  to: user.email,
  subject: "Your SplitPost account is ready",
  react: WelcomeEmail({ name: user.name }),
});
```

### Bonus grant — `lib/admin-actions.ts`

Add to `grantBonusGenerations` after the Firestore update:

```typescript
// Send notification email (fire and forget)
const user = await getUser(userId);
if (user?.email) {
  const { sendEmail } = await import("@/lib/email");
  const { BonusGrantedEmail } = await import("@/emails/BonusGranted");
  sendEmail({
    to: user.email,
    subject: `+${count} bonus generations added to your account`,
    react: BonusGrantedEmail({
      name: user.name,
      count,
      reason,
      expiryDate: expiryDays
        ? new Date(Date.now() + expiryDays * 86400000).toLocaleDateString("en-GB", {
            day: "numeric", month: "long", year: "numeric",
          })
        : undefined,
    }),
  });
}
```

### Trial activation — `/api/trial/activate`

Send after writing the trial object to Firestore.

### Trial expiring — needs a scheduled check

Options (in order of simplicity):

1. **Vercel Cron Job** — add a route `app/api/cron/trial-expiry/route.ts` and a `vercel.json` cron entry that runs it daily. The route queries Firestore for trials expiring in the next 24 hours and sends emails.
2. **Check on login** — when a user with an active trial logs in, check if expiry is within 24 hours and send the email if `trialExpiryEmailSent` is not set. Less reliable (depends on user logging in).

Vercel Cron is the right approach:

```json
// vercel.json
{
  "crons": [
    {
      "path": "/api/cron/trial-expiry",
      "schedule": "0 9 * * *"
    }
  ]
}
```

Runs daily at 9 AM UTC. The route is protected by checking `req.headers.get("authorization") === \`Bearer ${process.env.CRON_SECRET}\`` (Vercel injects this automatically for cron requests).

### Generation limit — `lib/usage-admin.ts`

In `checkUsageLimit`, when `data.generationsUsed >= limit` and `data.limitReachedEmailSent !== currentPeriodId`:

```typescript
// Send limit reached email (fire and forget, once per period)
if (data.generationsUsed >= limit && !data.limitReachedEmailSent?.includes(periodId)) {
  import("@/lib/email").then(({ sendEmail }) =>
    import("@/emails/LimitReached").then(({ LimitReachedEmail }) =>
      sendEmail({
        to: data.email,
        subject: "You've used all your generations this month",
        react: LimitReachedEmail({
          name: data.name,
          plan: data.plan,
          used: data.generationsUsed,
          limit,
        }),
      })
    )
  );
  // Mark as sent (fire and forget)
  transaction.update(userRef, { limitReachedEmailSent: periodId });
}
```

---

## 5. UNSUBSCRIBE SYSTEM

Promotional emails (bonus grants, holiday promos) must include an unsubscribe link. Service emails (welcome, trial activated, limit reached) do not.

### User document changes — `lib/types.ts`

Add to the `User` interface:

```typescript
emailPrefs?: {
  promotions: boolean;  // Default true. Set false on unsubscribe.
};
```

### Unsubscribe route — `app/api/email/unsubscribe/route.ts`

A GET route so it works as a direct link from the email. No auth required (the user clicks it from their inbox). Uses the user ID in the query string.

```typescript
import { NextRequest } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";

export async function GET(request: NextRequest) {
  const uid = request.nextUrl.searchParams.get("uid");
  const type = request.nextUrl.searchParams.get("type");

  if (!uid || type !== "promotions") {
    return new Response("Invalid request.", { status: 400 });
  }

  try {
    const db = getAdminDb();
    await db.collection("users").doc(uid).update({
      "emailPrefs.promotions": false,
    });

    // Return a simple branded HTML page confirming unsubscribe
    return new Response(
      `<!DOCTYPE html>
      <html><head><title>Unsubscribed</title></head>
      <body style="font-family: 'Segoe UI', Arial, sans-serif; background: #FAF7F5; display: flex; justify-content: center; padding: 80px 24px;">
        <div style="max-width: 400px; text-align: center;">
          <h1 style="font-family: Georgia, serif; color: #1E2A3A; font-size: 24px; font-weight: normal;">Unsubscribed</h1>
          <p style="color: #5E6D82; font-size: 15px; line-height: 24px; margin-top: 12px;">
            You will not receive promotional emails from SplitPost. Service emails (account confirmations, limit notifications) will still be sent.
          </p>
          <a href="https://splitpost.io/dashboard" style="color: #C47A8A; text-decoration: underline; font-size: 14px;">Back to dashboard</a>
        </div>
      </body></html>`,
      { headers: { "Content-Type": "text/html" }, status: 200 }
    );
  } catch {
    return new Response("Something went wrong.", { status: 500 });
  }
}
```

### Check before sending promotional emails

In `lib/email.ts`, add a helper:

```typescript
import { getAdminDb } from "@/lib/firebase-admin";

export async function canSendPromotional(userId: string): Promise<boolean> {
  const db = getAdminDb();
  const snap = await db.collection("users").doc(userId).get();
  if (!snap.exists) return false;
  const data = snap.data();
  // Default to true if emailPrefs not set (existing users before this feature)
  return data?.emailPrefs?.promotions !== false;
}
```

At every call site for promotional emails (bonus grants), check first:

```typescript
const canSend = await canSendPromotional(userId);
if (canSend) {
  sendEmail({ ... });
}
```

### Which emails are promotional

| Email | Promotional | Unsubscribe link |
|-------|------------|------------------|
| Welcome | No | No |
| Trial Activated | No | No |
| Trial Expiring | No | No |
| Limit Reached | No | No |
| Bonus Granted | Yes | Yes |
| Holiday promo | Yes | Yes |
| Power user reward | Yes | Yes |
| Referral credit | Yes | Yes |

---

## 6. FILE STRUCTURE

```
/emails
  /components
    Layout.tsx          — Base layout + reusable styled components (promotional flag + unsubscribe link)
  Welcome.tsx           — Account creation
  BonusGranted.tsx      — Bonus generations (holiday, referral, power user) — promotional
  TrialActivated.tsx    — Pro trial started
  TrialExpiring.tsx     — Trial ends in 24 hours
  LimitReached.tsx      — Generation cap hit
/lib
  email.ts              — Resend client wrapper + canSendPromotional() helper
/app/api/email
  /unsubscribe/route.ts — GET route for one-click unsubscribe from promotional emails
```

---

## 7. TESTING

React Email has a local dev server for previewing templates:

```bash
npx email dev --dir emails
```

Opens a browser preview at localhost:3030 where you can see each template rendered with sample data. Test before deploying.

For actual send testing, Resend provides test email addresses that don't count against your quota: `delivered@resend.dev`, `bounced@resend.dev`, etc.

---

## 8. FILES TO MODIFY

1. Run `npm install resend @react-email/components`
2. New: `lib/email.ts` — Resend client wrapper + `canSendPromotional()` helper
3. New: `emails/components/Layout.tsx` — Base layout with branded components, `promotional` flag, unsubscribe link
4. New: `emails/Welcome.tsx`
5. New: `emails/BonusGranted.tsx` — accepts `userId`, passes `promotional={true}` to Layout
6. New: `emails/TrialActivated.tsx`
7. New: `emails/TrialExpiring.tsx`
8. New: `emails/LimitReached.tsx`
9. New: `app/api/email/unsubscribe/route.ts` — GET route, sets `emailPrefs.promotions: false` on user doc, returns branded confirmation HTML
10. `lib/types.ts` — Add `emailPrefs?: { promotions: boolean }` and `limitReachedEmailSent?: string` to User interface
11. Integration: add welcome email send to signup flow (fire-and-forget, do not block signup)
12. Integration: add limit-reached email send to `lib/usage-admin.ts` (fire-and-forget, once per billing period)
13. `vercel.json` — Add cron job for trial expiry check (daily at 9 AM UTC)
14. New: `app/api/cron/trial-expiry/route.ts` — Daily trial expiry email job

Note: integration with `lib/admin-actions.ts` (bonus grants) and `app/api/trial/activate/route.ts` (trial activation) depends on the promo features spec. Those files may not exist yet. Build the email templates and client now. Wire up bonus/trial emails when those features are built. All promotional email call sites must check `canSendPromotional(userId)` before sending.

## FILES NOT TO MODIFY

- `.env.local` — API key is already added
- ImprovMX configuration — Resend handles outbound, ImprovMX handles inbound, they coexist
- Firestore security rules — All email sends are server-side via Admin SDK
- Stripe webhooks — Email integration comes later if needed for payment receipts
- Frontend components — Emails are server-side only
- DNS records — Domain already verified in Resend

---

## 9. COST

Free tier: 3,000 emails/month. At your scale, you will not hit this for months. Even with 500 users all receiving a welcome email, a limit email, and a monthly bonus email, that is 1,500 emails/month. Effectively free until you have thousands of active users.

---

## 10. VERIFICATION

After implementation, test the welcome email by creating a new account. Check:

1. Email arrives at the registered address
2. Sender shows as `SplitPost <hello@splitpost.io>` (not `onboarding@resend.dev`)
3. Email renders correctly in Gmail (desktop + mobile)
4. Branding matches: cream background, white card, DM Serif heading, navy text, rose accents
5. Dashboard link in CTA button works
6. Footer shows splitpost.io and settings link

For template previews without sending, use `npx email dev --dir emails` (opens at localhost:3030).
