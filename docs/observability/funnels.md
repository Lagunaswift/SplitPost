# PostHog Funnels

Definitions for rebuilding PostHog funnels from scratch if the project is ever wiped.

## Generation Quality Funnel

Tracks the full generation lifecycle to identify where failures occur.

**Steps (in order):**
1. `generation.started` — user initiated generation
2. `generation.completed` — generation returned successfully

**Failure branch:** `generation.failed` — any failure during the pipeline

**Properties available at each step:**
- `generation.started`: `platforms` (array), `planTier`, `seedLength`
- `generation.completed`: `platforms` (array of successful platforms), `durationMs`
- `generation.failed`: `failureStage` (generation|strip|validation|parse), `errorClass`

**Breakdown dimensions:** planTier, platform count, seedLength bucket (short/medium/long)

**Expected conversion rate:** >95% started → completed. Drops below 90% indicate a systemic issue.

## Upgrade Conversion Funnel

Tracks the free-to-paid conversion path.

**Steps (in order):**
1. `upgrade.checkout_started` — user clicked upgrade and was redirected to Stripe
2. `upgrade.completed` — Stripe webhook confirmed successful subscription

**Properties available at each step:**
- `upgrade.checkout_started`: `plan` (pro|agency)
- `upgrade.completed`: `plan` (pro|agency)

**Breakdown dimensions:** plan type

**Expected conversion rate:** Varies. A sudden drop in started → completed indicates Stripe webhook breakage, not conversion decline.

## Security Events (not a funnel — standalone monitoring)

- `security.injection_blocked` — prompt injection pattern detected in master content
- `security.output_leakage_blocked` — system prompt or credential leakage detected in output

These are standalone events, not funnel steps. Monitor volume and per-rule breakdowns.
