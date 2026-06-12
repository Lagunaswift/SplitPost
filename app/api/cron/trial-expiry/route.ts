import { NextRequest } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { sendEmail, canSendPromotional, signUnsubscribe } from "@/lib/email";
import { TrialExpiringEmail } from "@/emails/TrialExpiring";
import { User } from "@/lib/types";
import { getPostHogServer } from "@/lib/posthog-server";

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return new Response("Unauthorized", { status: 401 });
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const db = getAdminDb();
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const PAGE_SIZE = 200;

  let sent = 0;
  let lastDoc: FirebaseFirestore.QueryDocumentSnapshot | null = null;
  let hasMore = true;

  while (hasMore) {
    let q = db
      .collection("users")
      .where("trial.converted", "==", false)
      .where("trial.expiresAt", ">", now.toISOString())
      .where("trial.expiresAt", "<=", in24h.toISOString())
      .limit(PAGE_SIZE);

    if (lastDoc) q = q.startAfter(lastDoc);
    const snapshot = await q.get();
    hasMore = snapshot.size === PAGE_SIZE;
    if (snapshot.empty) break;
    lastDoc = snapshot.docs[snapshot.docs.length - 1];

    for (const doc of snapshot.docs) {
      const user = doc.data() as User;
      if (!user.trial) continue;

      const canSend = await canSendPromotional(doc.id);
      if (!canSend) continue;

      await sendEmail({
        to: user.email,
        subject: "Your Pro trial ends tomorrow",
        react: TrialExpiringEmail({
          name: user.name,
          generationsUsed: user.trial.generationsUsed,
          generationsCap: user.trial.generationsCap,
          userId: doc.id,
          unsubscribeSig: signUnsubscribe(doc.id),
        }),
        listUnsubscribeUserId: doc.id,
      });
      getPostHogServer()?.capture({
        distinctId: doc.id,
        event: "trial.expiry_reminded",
        properties: { generationsUsed: user.trial.generationsUsed, generationsCap: user.trial.generationsCap },
      });
      sent++;
    }
  }

  return Response.json({ ok: true, sent });
}
