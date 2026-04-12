# Architecture Map

## App Router layout

```
app/
  (auth)/              login, signup — unauthenticated routes
  (dashboard)/         dashboard layout wrapper
    dashboard/
      page.tsx                   project list
      projects/[id]/page.tsx     project detail (generation UI)
      projects/[id]/voice/       voice rule editor
      projects/[id]/articles/    article library
      projects/[id]/history/     generation history
      projects/new/              new project wizard
      settings/                  account settings
  api/                 all API routes (see below)
  blog/                MDX blog with [slug] dynamic route
  page.tsx             marketing landing page
  layout.tsx           root layout (providers, analytics)
  providers.tsx        client-side context providers
```

## API routes

| Route | Method | Purpose |
|---|---|---|
| `api/generate` | POST | Two-pass generation (primary revenue path) |
| `api/generate-ad` | POST | Ad copy generation |
| `api/generate-pillar-structure` | POST | Content pillar generation |
| `api/extract-voice` | POST | Voice extraction from sample text |
| `api/fetch-website-voice` | POST | Voice extraction from URL |
| `api/demo` | POST | Demo generation (unauthenticated, rate-limited) |
| `api/carousel/render` | POST | Satori/Resvg carousel image rendering |
| `api/carousel/image/[id]` | GET | Serve rendered carousel image |
| `api/carousel/download/[id]` | GET | Download carousel as ZIP/PDF |
| `api/auth/create-user` | POST | Signup — creates user + workspace via Admin SDK |
| `api/stripe/checkout` | POST | Create Stripe checkout session |
| `api/stripe/webhook` | POST | Stripe webhook handler |
| `api/stripe/portal` | POST | Stripe customer portal |
| `api/stripe/subscription` | GET | Current subscription status |
| `api/trial/activate` | POST | Activate free trial |
| `api/articles` | GET/POST | Article CRUD |
| `api/articles/[id]` | GET/PUT/DELETE | Single article operations |
| `api/projects` | POST | Create project |
| `api/cron/trial-expiry` | GET | Vercel cron — expire stale trials (daily 09:00 UTC) |
| `api/account/delete` | POST | Account deletion |
| `api/account/export` | GET | Data export |
| `api/email/welcome` | POST | Welcome email trigger |
| `api/email/unsubscribe` | POST | Email unsubscribe |
| `api/bug-report` | POST | Bug report submission |
| `api/referral/process` | POST | Referral processing |
| `api/recaptcha/verify` | POST | reCAPTCHA verification |
| `api/og` | GET | OG image generation |
| `api/admin/bonus` | POST | Admin: grant bonus generations |

## lib/ modules

| Module | Purpose |
|---|---|
| `prompt-assembly.ts` | Builds system prompts from structured voice data |
| `validation-assembly.ts` | Builds validation prompts from constraint rules |
| `platforms.ts` | Platform-specific instruction strings and format specs |
| `ad-platforms.ts` | Ad platform instruction strings |
| `ad-prompt-assembly.ts` | Ad-specific prompt assembly |
| `parse.ts` | Response parsing: carousel slides, threads, reels, stories, violations |
| `ad-parse.ts` | Ad response parsing |
| `validate.ts` | Injection detection, output leakage detection, URL validation |
| `types.ts` | All shared types, plan limits, platform definitions |
| `db-admin.ts` | Admin SDK Firestore helpers (server-side only) |
| `db.ts` | Client SDK Firestore helpers (client-side only) |
| `firebase-admin.ts` | Admin SDK app/db/auth singletons |
| `firebase.ts` | Client SDK app/db/auth singletons |
| `auth-server.ts` | Token verification for API routes |
| `api-error.ts` | Structured API error responses |
| `api-error-client.ts` | Client-side error parsing |
| `schemas.ts` | Zod request schemas |
| `rate-limit.ts` | Upstash Redis rate limiters |
| `plan-resolver.ts` | Plan tier limit resolution |
| `pricing.ts` | Per-model cost calculation |
| `usage-admin.ts` | Usage tracking (Admin SDK) |
| `usage.ts` | Usage display (client SDK) |
| `carousel-renderer.ts` | Satori + Resvg image rendering |
| `carousel-branding.ts` | Carousel branding configuration |
| `stripe.ts` | Stripe client initialisation |
| `email.ts` | Resend email sending |
| `logger.ts` | Structured logging and security telemetry |
| `posthog-server.ts` | Server-side PostHog client |
| `blog.ts` | MDX blog utilities |
| `json-ld.ts` | JSON-LD structured data |

## Infrastructure

- **Hosting**: Vercel (Next.js App Router)
- **Database**: Firestore (see `firebase-boundaries.md`)
- **Auth**: Firebase Auth (client-side sign-in, server-side token verification)
- **Billing**: Stripe (checkout, webhooks, customer portal)
- **Rate limiting**: Upstash Redis
- **Cron**: Vercel Cron (`vercel.json` — trial-expiry daily at 09:00 UTC)
- **Email**: Resend + react-email templates
- **Analytics**: PostHog (client-side JS + server-side Node)
- **Carousel rendering**: Satori (JSX to SVG) + Resvg (SVG to PNG) + pdf-lib (PNG to PDF)
