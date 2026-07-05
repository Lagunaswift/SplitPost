import { Resend } from "resend";
import crypto from "crypto";
import { getAdminDb } from "./firebase-admin";

export const DEFAULT_FROM = "SplitPost <hello@splitpost.io>";
export const DRIP_FROM = "James from SplitPost <james@splitpost.io>";

// Resolved lazily (like getResend below) so a missing secret fails fast at
// call time in production instead of silently signing with a public dev key.
function getUnsubSecret(): string {
  const secret = process.env.UNSUB_HMAC_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("UNSUB_HMAC_SECRET is not configured");
  }
  return "splitpost-unsub-dev-key";
}

export function signUnsubscribe(uid: string): string {
  return crypto.createHmac("sha256", getUnsubSecret()).update(uid).digest("hex").slice(0, 16);
}

export function verifyUnsubscribe(uid: string, sig: string): boolean {
  const expected = signUnsubscribe(uid);
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig.slice(0, 16).padEnd(16, "0")));
}

let _resend: Resend | null = null;
function getResend() {
  if (!_resend) {
    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not configured");
    }
    _resend = new Resend(process.env.RESEND_API_KEY);
  }
  return _resend;
}

export async function sendEmail({
  to,
  subject,
  react,
  text,
  html,
  from,
  scheduledAt,
  headers,
  listUnsubscribeUserId,
}: {
  to: string;
  subject: string;
  react?: React.ReactElement;
  text?: string;
  html?: string;
  from?: string;
  scheduledAt?: string;
  headers?: Record<string, string>;
  listUnsubscribeUserId?: string;
}): Promise<{ success: boolean; error?: string; messageId?: string }> {
  if (!react && !text && !html) {
    return { success: false, error: "sendEmail requires one of: react, text, html" };
  }

  const mergedHeaders: Record<string, string> = { ...headers };
  if (listUnsubscribeUserId) {
    const sig = signUnsubscribe(listUnsubscribeUserId);
    const unsubUrl = `https://splitpost.io/api/email/unsubscribe?uid=${listUnsubscribeUserId}&type=promotions&sig=${sig}`;
    mergedHeaders["List-Unsubscribe"] = `<${unsubUrl}>`;
    mergedHeaders["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }

  const MAX_RETRIES = 2;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const { data, error } = await getResend().emails.send({
        from: from ?? DEFAULT_FROM,
        to,
        subject,
        ...(react ? { react } : {}),
        ...(text ? { text } : {}),
        ...(html ? { html } : {}),
        ...(scheduledAt ? { scheduledAt } : {}),
        ...(Object.keys(mergedHeaders).length > 0 ? { headers: mergedHeaders } : {}),
      } as Parameters<ReturnType<typeof getResend>["emails"]["send"]>[0]);

      if (error) {
        const isTransient = error.message?.includes("rate") || error.message?.includes("5");
        if (isTransient && attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
          continue;
        }
        console.error(JSON.stringify({
          level: "error",
          route: "email",
          code: "EMAIL.SEND_FAILED",
          message: error.message,
          toHash: to ? to.replace(/(.{2}).*@/, "$1***@") : "unknown",
          subject,
          attempt,
          timestamp: new Date().toISOString(),
        }));
        return { success: false, error: error.message };
      }

      return { success: true, messageId: data?.id };
    } catch (err) {
      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
        continue;
      }
      console.error(JSON.stringify({
        level: "error",
        route: "email",
        code: "EMAIL.EXCEPTION",
        message: err instanceof Error ? err.message : "unknown",
        toHash: to ? to.replace(/(.{2}).*@/, "$1***@") : "unknown",
        subject,
        attempt,
        timestamp: new Date().toISOString(),
      }));
      return { success: false, error: "Failed to send email" };
    }
  }
  return { success: false, error: "Failed to send email after retries" };
}

export async function cancelScheduledEmail(messageId: string): Promise<boolean> {
  try {
    await getResend().emails.cancel(messageId);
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

export async function canSendPromotional(userId: string): Promise<boolean> {
  const db = getAdminDb();
  const snap = await db.collection("users").doc(userId).get();
  if (!snap.exists) return false;
  const data = snap.data();
  // Default to true if emailPrefs not set (existing users before this feature)
  return data?.emailPrefs?.promotions !== false;
}
