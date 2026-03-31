const RECAPTCHA_SECRET_KEY = process.env.RECAPTCHA_SECRET_KEY;
const SCORE_THRESHOLD = 0.5;

interface RecaptchaResponse {
  success: boolean;
  score?: number;
  action?: string;
  challenge_ts?: string;
  hostname?: string;
  "error-codes"?: string[];
}

export async function verifyRecaptcha(
  token: string,
  expectedAction: string
): Promise<{ ok: boolean; score?: number; error?: string }> {
  if (!RECAPTCHA_SECRET_KEY) {
    // Fail open in dev if secret not configured, fail closed in production
    if (process.env.NODE_ENV === "production") {
      return { ok: false, error: "reCAPTCHA not configured" };
    }
    return { ok: true, score: 1 };
  }

  try {
    const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret: RECAPTCHA_SECRET_KEY,
        response: token,
      }),
    });

    const data: RecaptchaResponse = await res.json();

    if (!data.success) {
      return { ok: false, error: `Verification failed: ${data["error-codes"]?.join(", ") ?? "unknown"}` };
    }

    if (data.action && data.action !== expectedAction) {
      return { ok: false, error: "Action mismatch" };
    }

    if (data.score !== undefined && data.score < SCORE_THRESHOLD) {
      return { ok: false, score: data.score, error: "Score too low" };
    }

    return { ok: true, score: data.score };
  } catch {
    return { ok: false, error: "reCAPTCHA verification request failed" };
  }
}
