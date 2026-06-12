import { NextRequest } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { cancelScheduledEmail, verifyUnsubscribe } from "@/lib/email";
import { rateLimiters, safeLimit, getClientIp } from "@/lib/rate-limit";

async function unsubscribeUser(uid: string): Promise<void> {
  const db = getAdminDb();
  const userRef = db.collection("users").doc(uid);

  await userRef.update({
    "emailPrefs.promotions": false,
  });

  const snap = await userRef.get();
  const data = snap.data();
  if (data) {
    const dripIds = Object.values(data.dripSequence?.scheduledEmailIds || {}) as string[];
    const reengIds = Object.values(data.reengagement?.scheduledEmailIds || {}) as string[];
    await Promise.allSettled([...dripIds, ...reengIds].map((id) => cancelScheduledEmail(id)));

    await userRef.update({
      "dripSequence.cancelledAt": new Date().toISOString(),
    });
  }
}

export async function GET(request: NextRequest) {
  const uid = request.nextUrl.searchParams.get("uid");
  const type = request.nextUrl.searchParams.get("type");
  const sig = request.nextUrl.searchParams.get("sig");

  if (!uid || type !== "promotions") {
    return new Response("Invalid request.", { status: 400 });
  }

  if (!sig || !verifyUnsubscribe(uid, sig)) {
    return new Response("Invalid or expired link.", { status: 403 });
  }

  const ip = getClientIp(request);
  const { success } = await safeLimit(rateLimiters.unsubscribe, `${ip}:${uid}`);
  if (!success) {
    return new Response("Too many requests. Try again later.", { status: 429 });
  }

  try {
    await unsubscribeUser(uid);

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

export async function POST(request: NextRequest) {
  const uid = request.nextUrl.searchParams.get("uid");
  const type = request.nextUrl.searchParams.get("type");
  const sig = request.nextUrl.searchParams.get("sig");

  if (!uid || type !== "promotions") {
    return new Response("Invalid request.", { status: 400 });
  }

  if (!sig || !verifyUnsubscribe(uid, sig)) {
    return new Response("Invalid or expired link.", { status: 403 });
  }

  const ip = getClientIp(request);
  const { success } = await safeLimit(rateLimiters.unsubscribe, `${ip}:${uid}`);
  if (!success) {
    return new Response("Too many requests. Try again later.", { status: 429 });
  }

  try {
    await unsubscribeUser(uid);
    return new Response(null, { status: 200 });
  } catch {
    return new Response("Something went wrong.", { status: 500 });
  }
}
