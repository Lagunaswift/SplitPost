import { NextRequest, NextResponse } from "next/server";
import { Webhook } from "svix";
import { getAdminDb } from "@/lib/firebase-admin";
import { cancelScheduledEmail } from "@/lib/email";
import { logError } from "@/lib/logger";

interface ResendWebhookPayload {
  type: string;
  data: {
    email_id: string;
    to: string[];
    from: string;
    created_at: string;
  };
}

export async function POST(request: NextRequest) {
  const svixId = request.headers.get("svix-id");
  const svixTimestamp = request.headers.get("svix-timestamp");
  const svixSignature = request.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json({ error: "Missing webhook headers" }, { status: 400 });
  }

  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) {
    logError("email/webhook", "WEBHOOK.SECRET_MISSING", new Error("RESEND_WEBHOOK_SECRET not configured"));
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  const body = await request.text();

  let payload: ResendWebhookPayload;
  try {
    const wh = new Webhook(secret);
    payload = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as ResendWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const { type, data } = payload;
  const recipientEmail = data.to?.[0];

  if (!recipientEmail) {
    return NextResponse.json({ received: true });
  }

  try {
    if (type === "email.bounced" || type === "email.complained") {
      const db = getAdminDb();
      const userSnap = await db
        .collection("users")
        .where("email", "==", recipientEmail)
        .limit(1)
        .get();

      if (!userSnap.empty) {
        const userDoc = userSnap.docs[0];
        const userData = userDoc.data();

        await userDoc.ref.update({
          "emailPrefs.promotions": false,
          "emailPrefs.bounced": true,
          "emailPrefs.bounceType": type === "email.bounced" ? "hard" : "complaint",
          "emailPrefs.bouncedAt": new Date().toISOString(),
        });

        const dripIds = Object.values(
          userData.dripSequence?.scheduledEmailIds || {}
        ) as string[];
        const reengIds = Object.values(
          userData.reengagement?.scheduledEmailIds || {}
        ) as string[];
        await Promise.allSettled(
          [...dripIds, ...reengIds].map((id) => cancelScheduledEmail(id))
        );

        console.log(JSON.stringify({
          level: "info",
          route: "email/webhook",
          event: "EMAIL.SUPPRESSED",
          type,
          recipientEmail,
          cancelledCount: dripIds.length + reengIds.length,
        }));
      }
    }
  } catch (error) {
    logError("email/webhook", "EMAIL.WEBHOOK_FAILED", error, {
      type,
      email: recipientEmail,
    });
  }

  return NextResponse.json({ received: true });
}
