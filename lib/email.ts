import { Resend } from "resend";
import { getAdminDb } from "./firebase-admin";

export const DEFAULT_FROM = "SplitPost <hello@splitpost.io>";
export const DRIP_FROM = "James from SplitPost <james@splitpost.io>";

let _resend: Resend | null = null;
function getResend() {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY);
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
}: {
  to: string;
  subject: string;
  react?: React.ReactElement;
  text?: string;
  html?: string;
  from?: string;
  scheduledAt?: string;
}): Promise<{ success: boolean; error?: string; messageId?: string }> {
  if (!react && !text && !html) {
    return { success: false, error: "sendEmail requires one of: react, text, html" };
  }
  try {
    const { data, error } = await getResend().emails.send({
      from: from ?? DEFAULT_FROM,
      to,
      subject,
      ...(react ? { react } : {}),
      ...(text ? { text } : {}),
      ...(html ? { html } : {}),
      ...(scheduledAt ? { scheduledAt } : {}),
    } as Parameters<ReturnType<typeof getResend>["emails"]["send"]>[0]);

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
