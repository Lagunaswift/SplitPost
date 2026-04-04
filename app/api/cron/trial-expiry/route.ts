import { NextRequest } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { sendEmail } from "@/lib/email";
import { TrialExpiringEmail } from "@/emails/TrialExpiring";
import { User } from "@/lib/types";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const db = getAdminDb();
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  // Find users with trials expiring in the next 24 hours
  const snapshot = await db
    .collection("users")
    .where("trial.converted", "==", false)
    .get();

  let sent = 0;

  for (const doc of snapshot.docs) {
    const user = doc.data() as User;
    if (!user.trial) continue;

    const expiresAt = new Date(user.trial.expiresAt);

    // Trial expires within 24 hours and hasn't expired yet
    if (expiresAt > now && expiresAt <= in24h) {
      await sendEmail({
        to: user.email,
        subject: "Your Pro trial ends tomorrow",
        react: TrialExpiringEmail({
          name: user.name,
          generationsUsed: user.trial.generationsUsed,
          generationsCap: user.trial.generationsCap,
        }),
      });
      sent++;
    }
  }

  return Response.json({ ok: true, sent });
}
