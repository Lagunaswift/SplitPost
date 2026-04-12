# PostHog Alerts

Definitions for rebuilding PostHog alerts from scratch. Each alert includes the trigger condition, the action, and the rationale.

## Alert 1: Generation Failure Spike

**Event:** `generation.failed`
**Condition:** More than 5 occurrences in any 1-hour window
**Action:** Slack notification to #eng-alerts
**Rationale:** A baseline of 0-2 failures per hour is normal (transient API errors, edge-case inputs). Sustained failures above 5/hour indicate a systemic issue — model outage, broken prompt assembly, or Firestore unavailability. The threshold should be tuned as traffic grows.

**PostHog setup:** Insights > Trends > `generation.failed` count > 1h interval > Alert when value > 5

## Alert 2: Output Leakage (Any Occurrence)

**Event:** `security.output_leakage_blocked`
**Condition:** Any occurrence (count > 0 in any 1-hour window)
**Action:** Slack notification to #eng-alerts + email to owner
**Rationale:** Output leakage means the model echoed system prompt internals, credential patterns, or structural markers into user-facing output. Even one occurrence is a paging-worthy signal — the containment worked (the output was blocked), but the root cause needs investigation.

**PostHog setup:** Insights > Trends > `security.output_leakage_blocked` count > 1h interval > Alert when value > 0

## Alert 3: Upgrade Conversion Drop

**Event:** `upgrade.checkout_started` → `upgrade.completed`
**Condition:** Conversion rate drops below 50% of the trailing 14-day average
**Action:** Slack notification to #eng-alerts
**Rationale:** A sudden conversion rate drop means users are starting checkout but not completing — most commonly caused by Stripe webhook delivery failure, webhook signature mismatch, or a broken post-checkout redirect. This alert catches Stripe integration breakage before revenue is visibly affected.

**PostHog setup:** Funnels > Upgrade Conversion > Conversion rate > 14-day trailing average > Alert when rate drops by >50%
