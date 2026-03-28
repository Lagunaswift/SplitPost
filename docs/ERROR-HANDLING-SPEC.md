# SplitPost — Error Handling & Bug Reporting Spec

> **Claude Code implementation document.** This spec covers two things: standardising API error responses across all routes, and adding a polished in-app bug report system. Both ship together because the bug report flow depends on machine-readable error codes.

---

## Problem

Error handling is inconsistent across routes. Some return bare strings (`"Generation failed. Please try again."`), others return contextual messages, and the new `extract-voice` route has proper error codes (`ERR_NO_JSON`, `ERR_PARSE`). There is no way for users to report bugs, and no way for us to trace what went wrong when they do.

---

## 1. Standardised Error Response Shape

### `lib/api-error.ts`

Every API route must return errors in this shape:

```typescript
interface ApiErrorResponse {
  error: string;       // User-friendly message (displayed in UI)
  code: string;        // Machine-readable error code (included in bug reports)
  detail?: string;     // Optional extra context (never sensitive — no user IDs, tokens, or internal paths)
}
```

Create a helper that builds `NextResponse` objects:

```typescript
import { NextResponse } from "next/server";

interface ApiErrorOptions {
  error: string;
  code: string;
  status: number;
  detail?: string;
}

export function apiError({ error, code, status, detail }: ApiErrorOptions): NextResponse {
  const body: Record<string, string> = { error, code };
  if (detail) body.detail = detail;
  return NextResponse.json(body, { status });
}
```

### Error Code Convention

Codes are uppercase, dot-namespaced by route context:

| Code | Route | Status | User message |
|------|-------|--------|-------------|
| `AUTH.MISSING` | All authenticated | 401 | "Please sign in to continue." |
| `AUTH.INVALID` | All authenticated | 401 | "Session expired. Please sign in again." |
| `RATE_LIMIT.IP` | All | 429 | "Too many requests. Try again in a moment." |
| `RATE_LIMIT.QUOTA` | generate | 429 | "Generation limit reached (X/Y). Upgrade your plan for more." |
| `RATE_LIMIT.DEMO` | demo | 429 | "You have used your free preview. Create a free account to generate 10 more with your own voice rules." |
| `INPUT.INVALID_JSON` | All that parse body | 400 | "Could not read the request." |
| `INPUT.VALIDATION` | All | 400 | (contextual — e.g. "Content is required and must be under 500 characters") |
| `INPUT.INJECTION` | generate, demo | 422 | "Content contains patterns that cannot be processed." |
| `INPUT.CONTENT_TOO_LONG` | generate | 400 | "Content exceeds the X character limit for your plan." |
| `PROJECT.NOT_FOUND` | generate, projects | 404 | "Project not found." |
| `PROJECT.LIMIT` | projects | 403 | "You have reached the project limit for your plan." |
| `PLAN.PILLAR_LOCKED` | generate | 403 | "This pillar is not available on your current plan." |
| `PLAN.PLATFORM_LOCKED` | generate | 403 | "Platform(s) X require a higher plan." |
| `PLAN.ALREADY_PAID` | stripe/checkout | 400 | "Already on a paid plan." |
| `USER.NOT_FOUND` | Various | 404 | "Account not found." |
| `VOICE.EXTRACT_FAILED` | extract-voice | 500 | "Voice extraction failed. Please try again." |
| `VOICE.NO_JSON` | extract-voice | 502 | "The AI response could not be parsed. Please try again." |
| `VOICE.PARSE_ERROR` | extract-voice | 502 | "The AI returned an unexpected format. Please try again." |
| `WEBSITE.UNREACHABLE` | fetch-website-voice | 422 | "Could not reach that URL. Check it is publicly accessible." |
| `WEBSITE.TIMEOUT` | fetch-website-voice | 408 | "The website took too long to respond. Try again or skip this step." |
| `WEBSITE.BLOCKED` | fetch-website-voice | 422 | "That website blocked our request." |
| `WEBSITE.NO_TEXT` | fetch-website-voice | 422 | "Not enough readable text found on that page to analyse." |
| `WEBSITE.EXTRACT_FAILED` | fetch-website-voice | 500 | "Could not extract a voice profile from that page." |
| `GENERATE.FAILED` | generate | 500 | "Generation failed. Please try again." |
| `GENERATE.VALIDATION_FAILED` | generate | 502 | "The validation pass failed. Your content was generated but could not be checked." |
| `GENERATE.LEAKAGE` | generate, demo | 500 | "Generation produced unexpected output. Please try again." |
| `GENERATE.NO_OUTPUT` | generate | 502 | "The AI returned an empty response. Please try again." |
| `PILLAR.STRUCTURE_FAILED` | generate-pillar-structure | 500 | "Could not generate structure. The pillar is still usable without it." |
| `STRIPE.CHECKOUT_FAILED` | stripe/checkout | 500 | "Failed to create checkout session." |
| `STRIPE.PORTAL_FAILED` | stripe/portal | 500 | "Failed to create billing portal session." |
| `STRIPE.NO_BILLING` | stripe/portal | 400 | "No billing account found." |
| `UNKNOWN` | Any catch block | 500 | "Something went wrong. If this keeps happening, report it below." |

### Migration

Update every API route to use `apiError()` instead of raw `NextResponse.json({ error: "..." })`. This is mechanical — the user messages stay the same (or improve), but every response now includes a `code` field.

**Routes to update (in order of priority):**

1. `app/api/generate/route.ts` — highest traffic, most error paths
2. `app/api/extract-voice/route.ts` — already has codes, align format
3. `app/api/fetch-website-voice/route.ts` — multiple error paths
4. `app/api/demo/route.ts` — user's first impression
5. `app/api/generate-pillar-structure/route.ts`
6. `app/api/stripe/checkout/route.ts`
7. `app/api/stripe/portal/route.ts`
8. `app/api/projects/route.ts`

Also update `lib/auth-server.ts` — the `unauthorisedResponse()` helper should return the standardised shape with `AUTH.MISSING`.

Also update `lib/rate-limit.ts` — the `rateLimitExceededResponse()` helper should return the standardised shape with `RATE_LIMIT.IP`.

---

## 2. Frontend Error Type

### `lib/api-error-client.ts`

Typed representation of error responses on the client:

```typescript
export interface ApiError {
  error: string;
  code: string;
  detail?: string;
}

export function isApiError(data: unknown): data is ApiError {
  return (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    "code" in data &&
    typeof (data as ApiError).error === "string" &&
    typeof (data as ApiError).code === "string"
  );
}

/**
 * Parse a fetch Response into either data or a typed ApiError.
 * Usage: const [data, err] = await parseApiResponse<GenerateResult>(res);
 */
export async function parseApiResponse<T>(
  res: Response
): Promise<[T, null] | [null, ApiError]> {
  const json = await res.json();
  if (!res.ok && isApiError(json)) {
    return [null, json];
  }
  if (!res.ok) {
    return [null, { error: json.error ?? "Something went wrong.", code: "UNKNOWN" }];
  }
  return [json as T, null];
}
```

---

## 3. Bug Report System

### 3a. Firestore Collection: `bug_reports`

```typescript
interface BugReport {
  id: string;               // Auto-generated Firestore doc ID
  userId: string | null;    // null for unauthenticated (demo) reports
  userEmail: string | null;
  errorCode: string;        // The machine-readable code from the error response
  errorMessage: string;     // The user-friendly error message
  errorDetail?: string;     // The detail field if present
  route: string;            // Which API route failed, e.g. "/api/generate"
  userMessage: string;      // Free-text from the user describing what happened
  metadata: {
    url: string;            // Current page URL
    userAgent: string;
    timestamp: string;      // ISO 8601
    plan?: string;          // User's plan at time of report
    projectId?: string;     // If the error was project-specific
  };
  status: "new" | "reviewed" | "resolved";
  createdAt: string;        // ISO 8601
}
```

### Firestore Security Rules

Add to `firestore.rules`:

```
// BUG REPORTS — users can create their own, no read/update/delete from client
match /bug_reports/{reportId} {
  allow create: if isAuthenticated()
    && request.resource.data.userId == request.auth.uid
    && request.resource.data.keys().hasAll(['errorCode', 'errorMessage', 'route', 'userMessage', 'metadata', 'status', 'createdAt'])
    && request.resource.data.status == 'new';
  allow read, update, delete: if false;
}
```

Note: unauthenticated bug reports (from the demo/landing page) go through the API route below with server-side writes using Admin SDK, since the client Firestore rules require auth.

### 3b. API Route: `POST /api/bug-report`

For both authenticated and unauthenticated users. Uses Admin SDK to write.

```typescript
// app/api/bug-report/route.ts

import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken } from "@/lib/auth-server";
import { rateLimiters, rateLimitExceededResponse, getClientIp } from "@/lib/rate-limit";
import { isValidString } from "@/lib/validate";
import { apiError } from "@/lib/api-error";
// Uses Admin SDK — not client Firestore
import { adminDb } from "@/lib/firebase-admin";

export async function POST(request: NextRequest) {
  // 1. Rate limit — tight, IP-based (prevent spam)
  const ip = getClientIp(request);
  const ipLimit = await rateLimiters.globalIp.limit(ip);
  if (!ipLimit.success) return rateLimitExceededResponse(ipLimit.reset);

  // 2. Optional auth — bug reports work for unauthenticated users too
  const userId = await verifyAuthToken(request);

  // 3. Parse body
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return apiError({ error: "Invalid request.", code: "INPUT.INVALID_JSON", status: 400 });
  }

  // 4. Validate required fields
  const { errorCode, errorMessage, route, userMessage, metadata } = body;

  if (!isValidString(errorCode, 100)) {
    return apiError({ error: "Error code is required.", code: "INPUT.VALIDATION", status: 400 });
  }
  if (!isValidString(errorMessage, 500)) {
    return apiError({ error: "Error message is required.", code: "INPUT.VALIDATION", status: 400 });
  }
  if (!isValidString(route, 200)) {
    return apiError({ error: "Route is required.", code: "INPUT.VALIDATION", status: 400 });
  }
  if (!isValidString(userMessage, 2000)) {
    return apiError({ error: "Please describe the issue (under 2000 characters).", code: "INPUT.VALIDATION", status: 400 });
  }

  // 5. Write to Firestore via Admin SDK
  try {
    const reportRef = adminDb.collection("bug_reports").doc();
    await reportRef.set({
      id: reportRef.id,
      userId: userId ?? null,
      userEmail: null,  // Populated server-side if userId exists — look up from users collection
      errorCode,
      errorMessage,
      errorDetail: typeof body.errorDetail === "string" ? body.errorDetail.slice(0, 500) : null,
      route,
      userMessage: (userMessage as string).slice(0, 2000),
      metadata: {
        url: typeof (metadata as Record<string, unknown>)?.url === "string"
          ? ((metadata as Record<string, unknown>).url as string).slice(0, 500)
          : "",
        userAgent: typeof (metadata as Record<string, unknown>)?.userAgent === "string"
          ? ((metadata as Record<string, unknown>).userAgent as string).slice(0, 500)
          : "",
        timestamp: new Date().toISOString(),
        plan: typeof (metadata as Record<string, unknown>)?.plan === "string"
          ? (metadata as Record<string, unknown>).plan as string
          : undefined,
        projectId: typeof (metadata as Record<string, unknown>)?.projectId === "string"
          ? (metadata as Record<string, unknown>).projectId as string
          : undefined,
      },
      status: "new",
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, reportId: reportRef.id });
  } catch (error) {
    console.error("[bug-report] Write error:", error instanceof Error ? error.message : "unknown");
    return apiError({ error: "Could not submit report. Please try again.", code: "UNKNOWN", status: 500 });
  }
}
```

### Rate Limiter

Add a dedicated bug report rate limiter in `lib/rate-limit.ts`:

```typescript
bugReport: new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 h"),  // 5 reports per hour per IP
  prefix: "rl:bug",
}),
```

Use this instead of `globalIp` in the bug report route for tighter control.

---

## 4. UI Components

### 4a. `components/ui/BugReportModal.tsx`

A modal that slides up when triggered. Pre-populated with error context, user just adds a description.

**Design language** — matches existing SplitPost patterns:

- Background: `var(--card-bg)` with `var(--border)` border
- Rounded: `rounded-2xl`
- Inputs: `rounded-xl border-[1.5px] border-[var(--border)]` with `focus:border-[var(--rose)]`
- Primary button: `bg-[var(--rose)] text-white rounded-xl`
- Secondary button: `text-[var(--navy-faint)]`
- Mono labels: `font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)]`
- Backdrop: `bg-black/40 backdrop-blur-sm`

**Component props:**

```typescript
interface BugReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  errorCode: string;
  errorMessage: string;
  errorDetail?: string;
  route: string;            // e.g. "/api/generate"
  projectId?: string;       // if relevant
}
```

**Layout:**

```
┌─────────────────────────────────────────┐
│  Report an issue                    ✕   │
│                                         │
│  ERROR CODE          ROUTE              │
│  ERR_NO_JSON         /api/extract-voice │
│                                         │
│  ERROR                                  │
│  ┌─────────────────────────────────┐    │
│  │ The AI response could not be    │    │
│  │ parsed. Please try again.       │    │
│  └─────────────────────────────────┘    │
│                                         │
│  WHAT WERE YOU DOING?                   │
│  ┌─────────────────────────────────┐    │
│  │                                 │    │
│  │ (textarea — user types here)    │    │
│  │                                 │    │
│  └─────────────────────────────────┘    │
│  0/2000                                 │
│                                         │
│  ┌──────────────┐  ┌──────────────┐     │
│  │   Cancel     │  │   Send report│     │
│  └──────────────┘  └──────────────┘     │
│                                         │
│  Your report helps us fix bugs faster.  │
│  We may follow up by email.             │
└─────────────────────────────────────────┘
```

**States:**

- **Idle**: form shown, send button enabled when user message ≥ 10 chars
- **Submitting**: send button shows `LoadingLogo` inline (small, `size={20}`, `direction="row"`) with message "Sending report..."
- **Success**: form replaced with confirmation — sage-coloured box with checkmark, "Report submitted. Reference: `{reportId}`". Auto-close after 3 seconds or on click.
- **Error**: rose-coloured inline error below the submit button. Does not close the modal.

**Behaviour:**

- Escape key and backdrop click close the modal (but not during submission)
- Focus trapped inside modal when open
- `userMessage` textarea auto-focuses on open
- Metadata auto-collected: `window.location.href`, `navigator.userAgent`, user plan from auth context

### 4b. `components/ui/ErrorBanner.tsx`

A reusable inline error display that replaces the current ad-hoc error rendering across the app. Shows the error message and a "Report this" link that opens the bug report modal.

```typescript
interface ErrorBannerProps {
  error: ApiError;
  route: string;
  projectId?: string;
  onDismiss?: () => void;     // optional dismiss
  className?: string;
}
```

**Design:**

```
┌─ rose-light bg ──────────────────────────────────┐
│  ⚠  Content exceeds the 5,000 character limit    │
│     for your plan.                          ✕     │
│                                                   │
│     Report this issue →                           │
└───────────────────────────────────────────────────┘
```

- Background: `var(--rose-light)`
- Border: `border border-[var(--rose)]/20`
- Icon: inline SVG warning triangle in `var(--rose-deep)`
- "Report this issue →" link: `text-[var(--rose-deep)]`, opens `BugReportModal`
- Dismiss ✕ only shown if `onDismiss` prop provided
- The "Report this issue" link is hidden for errors where reporting makes no sense (validation errors like `INPUT.VALIDATION`, `RATE_LIMIT.*`, `PLAN.*`). Show it only for 500-level and 502-level codes, plus `UNKNOWN`.

**Logic for showing/hiding report link:**

```typescript
const REPORTABLE_PREFIXES = ["VOICE.", "WEBSITE.EXTRACT", "GENERATE.", "PILLAR.", "STRIPE.", "UNKNOWN"];
const isReportable = REPORTABLE_PREFIXES.some(prefix => error.code.startsWith(prefix))
  || error.code === "UNKNOWN";
```

### 4c. Integration Points

Replace existing error displays with `ErrorBanner` in:

1. **`app/(dashboard)/dashboard/projects/[id]/generate/page.tsx`** — generation errors (highest impact)
2. **`components/onboarding/OnboardingWizard.tsx`** — voice extraction and website fetch errors
3. **`app/(dashboard)/dashboard/projects/[id]/voice/page.tsx`** — voice save errors
4. **`app/(public)/page.tsx`** or wherever the demo lives — demo generation errors
5. **`app/(dashboard)/dashboard/page.tsx`** — project action errors (trash/restore/delete)

The integration pattern is:

```typescript
// Before (current pattern — scattered across components)
const [error, setError] = useState<string | null>(null);
// ... later ...
if (!res.ok) {
  const data = await res.json();
  setError(data.error ?? "Something went wrong");
}

// After (standardised)
const [error, setError] = useState<ApiError | null>(null);
// ... later ...
const [data, err] = await parseApiResponse<GenerateResult>(res);
if (err) {
  setError(err);
  return;
}
// ... use data ...
```

---

## 5. Settings / Support Page Addition

### Add "Help & Support" section to settings or as a standalone route

Not a full support ticketing system — just a clean entry point.

**`app/(dashboard)/dashboard/settings/page.tsx`** — add a section:

```
HELP & SUPPORT

Having trouble? You can report a bug directly from any error message
using the "Report this issue" link, or contact us at:

  support@splitpost.co

Bug reports include diagnostic information (error code, page URL,
browser) to help us resolve issues faster. We never include your
content or voice profile in reports.
```

This is informational only — no form here. The actual reporting happens via the modal on error states. This just tells users the mechanism exists and what data is shared.

---

## 6. Structured Server Logging

### Upgrade `console.error` to structured format

Every API route catch block currently does:

```typescript
console.error("[route-name] Error:", error instanceof Error ? error.message : "unknown");
```

Upgrade to include the error code for log correlation:

```typescript
import { logError } from "@/lib/logger";

// lib/logger.ts
export function logError(
  route: string,
  code: string,
  error: unknown,
  context?: Record<string, string | number | undefined>
) {
  console.error(JSON.stringify({
    level: "error",
    route,
    code,
    message: error instanceof Error ? error.message : "unknown",
    stack: error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : undefined,
    ...context,
    timestamp: new Date().toISOString(),
  }));
}
```

This gives us JSON-structured logs in Vercel that we can search by error code, correlate with bug reports, and eventually pipe into a log aggregator if needed.

---

## 7. Implementation Order

1. **`lib/api-error.ts`** — the helper function. No dependencies.
2. **`lib/api-error-client.ts`** — client types and `parseApiResponse`. No dependencies.
3. **`lib/logger.ts`** — structured logging helper. No dependencies.
4. **Migrate all API routes** — mechanical, route by route. Start with `generate` since it has the most error paths.
5. **Update `lib/auth-server.ts`** — `unauthorisedResponse()` uses new shape.
6. **Update `lib/rate-limit.ts`** — `rateLimitExceededResponse()` uses new shape, add `bugReport` limiter.
7. **`POST /api/bug-report`** — new route.
8. **Firestore rules** — add `bug_reports` collection rules.
9. **`components/ui/BugReportModal.tsx`** — the modal.
10. **`components/ui/ErrorBanner.tsx`** — the inline error component.
11. **Integration** — replace error displays in generate page, onboarding, demo, dashboard.
12. **Settings page** — add help & support section.

Steps 1-6 are backend-only and can ship without any UI changes. Steps 7-11 are the user-facing layer. Step 12 is polish.

---

## 8. What This Does NOT Include

- **Admin dashboard for reviewing reports** — read them in the Firebase console for now. Build an admin view when volume justifies it.
- **Screenshot capture** — overkill at this stage. The error code + route + user description is enough.
- **Email notifications on new reports** — add a Firestore trigger later if volume grows. For now, check the collection periodically.
- **Sentry / error monitoring service** — the structured logging + bug reports cover the same ground without another vendor dependency. Revisit when you have paying users hitting real scale.

---

## 9. Data Privacy Note

Bug reports intentionally exclude:

- Master content (what the user pasted)
- Voice profile data
- Generated output
- Auth tokens or credentials
- Firestore document contents

They include only: error code, error message, route path, page URL, browser user agent, user's plan tier, and the user's own description. This aligns with the "no tracking, essential data only" principle in the privacy policy.
