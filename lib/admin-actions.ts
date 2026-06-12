import { getAdminDb } from "./firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { sendEmail, canSendPromotional, signUnsubscribe } from "./email";
import { getUser } from "./db-admin";
import { BonusGrantedEmail } from "@/emails/BonusGranted";

export async function grantBonusGenerations(
  userId: string,
  count: number,
  reason: string,
  expiryDays?: number
): Promise<void> {
  const db = getAdminDb();
  const update: Record<string, unknown> = {
    bonusGenerations: FieldValue.increment(count),
    bonusReason: reason,
  };
  if (expiryDays) {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + expiryDays);
    update.bonusExpiry = expiry.toISOString();
  }
  await db.collection("users").doc(userId).update(update);

  // Send notification email (fire and forget)
  const user = await getUser(userId);
  if (user?.email) {
    canSendPromotional(userId).then((canSend) => {
      if (canSend) {
        sendEmail({
          to: user.email,
          subject: `+${count} bonus generations added to your account`,
          listUnsubscribeUserId: userId,
          react: BonusGrantedEmail({
            name: user.name,
            userId,
            count,
            reason,
            unsubscribeSig: signUnsubscribe(userId),
            expiryDate: expiryDays
              ? new Date(Date.now() + expiryDays * 86400000).toLocaleDateString("en-GB", {
                  day: "numeric", month: "long", year: "numeric",
                })
              : undefined,
          }),
        });
      }
    });
  }
}

export async function grantBonusToBatch(
  userIds: string[],
  count: number,
  reason: string,
  expiryDays?: number
): Promise<void> {
  const db = getAdminDb();
  const batch = db.batch();
  for (const uid of userIds) {
    const ref = db.collection("users").doc(uid);
    const update: Record<string, unknown> = {
      bonusGenerations: FieldValue.increment(count),
      bonusReason: reason,
    };
    if (expiryDays) {
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + expiryDays);
      update.bonusExpiry = expiry.toISOString();
    }
    batch.update(ref, update);
  }
  await batch.commit();
}

export async function grantBonusToAllPaid(
  count: number,
  reason: string,
  expiryDays: number
): Promise<number> {
  const db = getAdminDb();
  const paidUsers = await db.collection("users")
    .where("plan", "in", ["pro", "agency"])
    .get();

  const userIds = paidUsers.docs.map((d) => d.id);
  if (userIds.length > 0) {
    await grantBonusToBatch(userIds, count, reason, expiryDays);
  }
  return userIds.length;
}
