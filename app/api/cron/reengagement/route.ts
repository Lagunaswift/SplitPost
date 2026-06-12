import { NextRequest } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { sendEmail, DRIP_FROM, canSendPromotional, signUnsubscribe } from "@/lib/email";
import { Reeng1Friction } from "@/emails/Reeng1Friction";
import { Reeng2Speed } from "@/emails/Reeng2Speed";
import { Reeng3Direct } from "@/emails/Reeng3Direct";

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return new Response("Unauthorised", { status: 401 });
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return new Response("Unauthorised", { status: 401 });
  }

  const db = getAdminDb();

  const lockRef = db.collection("cron_locks").doc("reengagement");
  const lockAcquired = await db.runTransaction(async (tx) => {
    const lockSnap = await tx.get(lockRef);
    const lockData = lockSnap.data();
    if (lockData?.lockedUntil && new Date(lockData.lockedUntil) > new Date()) {
      return false;
    }
    tx.set(lockRef, { lockedUntil: new Date(Date.now() + 5 * 60 * 1000).toISOString() });
    return true;
  });
  if (!lockAcquired) {
    return Response.json({ status: "skipped", reason: "concurrent_run" });
  }

  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();

  const snapshot = await db
    .collection("users")
    .where("plan", "==", "free")
    .where("generationsUsed", "==", 0)
    .where("createdAt", "<=", fourteenDaysAgo)
    .limit(50)
    .get();

  let sent = 0;
  let skipped = 0;

  for (const doc of snapshot.docs) {
    const data = doc.data();

    if (data.reengagement?.startedAt || data.reengagement?.sentAt || data.dripSequence?.cancelledAt) {
      skipped++;
      continue;
    }

    const canSend = await canSendPromotional(doc.id);
    if (!canSend) {
      skipped++;
      continue;
    }

    await doc.ref.update({ "reengagement.startedAt": new Date().toISOString() });

    const messageIds: Record<string, string> = {};

    const r1 = await sendEmail({
      to: data.email,
      subject: "still have 3 free generations",
      react: Reeng1Friction({ name: data.name || undefined, userId: doc.id, unsubscribeSig: signUnsubscribe(doc.id) }),
      from: DRIP_FROM,
      listUnsubscribeUserId: doc.id,
    });
    if (r1.messageId) messageIds.reeng1 = r1.messageId;

    const r2 = await sendEmail({
      to: data.email,
      subject: "what 1 generation takes",
      react: Reeng2Speed({ userId: doc.id, unsubscribeSig: signUnsubscribe(doc.id) }),
      from: DRIP_FROM,
      scheduledAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
      listUnsubscribeUserId: doc.id,
    });
    if (r2.messageId) messageIds.reeng2 = r2.messageId;

    const r3 = await sendEmail({
      to: data.email,
      subject: "is something broken?",
      react: Reeng3Direct({ name: data.name || undefined, userId: doc.id, unsubscribeSig: signUnsubscribe(doc.id) }),
      from: DRIP_FROM,
      scheduledAt: new Date(Date.now() + 120 * 60 * 60 * 1000).toISOString(),
      listUnsubscribeUserId: doc.id,
    });
    if (r3.messageId) messageIds.reeng3 = r3.messageId;

    await db.collection("users").doc(doc.id).update({
      "reengagement.sentAt": new Date().toISOString(),
      "reengagement.scheduledEmailIds": messageIds,
    });

    sent++;
  }

  await lockRef.delete();
  return Response.json({ sent, skipped, total: snapshot.size });
}
