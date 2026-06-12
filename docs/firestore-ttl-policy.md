# Firestore TTL Policy Setup

Collections with `expiresAt` fields that need TTL policies configured in the Firebase Console.

## Required TTL Policies

| Collection | Field | Retention | Notes |
|---|---|---|---|
| `daily_stats` | `expiresAt` | 90 days | Set by generation routes |
| `stripe_events` | `processedAt` | 30 days | Idempotency records |
| `audit_log` | `expiresAt` | 365 days | GDPR deletion audit trail |

## Setup Steps

1. Open Firebase Console > Firestore > Indexes > TTL Policies
2. For each collection above, create a TTL policy on the specified field
3. Documents are deleted automatically once the field value is in the past

## Verification

After configuring, check Firestore usage metrics after 48 hours to confirm automatic deletion is running.
