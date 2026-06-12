const REQUIRED_SERVER_VARS = [
  "ANTHROPIC_API_KEY",
  "FIREBASE_SERVICE_ACCOUNT",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "STRIPE_PRO_PRICE_ID",
  "STRIPE_AGENCY_PRICE_ID",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "CRON_SECRET",
  "RESEND_API_KEY",
  "RESEND_WEBHOOK_SECRET",
  "UNSUB_HMAC_SECRET",
  "RECAPTCHA_SECRET_KEY",
] as const;

const REQUIRED_PUBLIC_VARS = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_APP_URL",
] as const;

export function validateEnv(): { valid: boolean; missing: string[] } {
  const missing: string[] = [];

  for (const key of REQUIRED_SERVER_VARS) {
    if (!process.env[key]) missing.push(key);
  }

  for (const key of REQUIRED_PUBLIC_VARS) {
    if (!process.env[key]) missing.push(key);
  }

  return { valid: missing.length === 0, missing };
}

let validated = false;

export function assertEnv(): void {
  if (validated) return;
  validated = true;

  const { valid, missing } = validateEnv();
  if (!valid) {
    console.error(
      `[env] Missing required environment variables:\n  ${missing.join("\n  ")}\n` +
      `See .env.local.example for documentation.`
    );
  }
}
