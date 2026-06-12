import { sendEmail, DRIP_FROM, canSendPromotional, signUnsubscribe } from "@/lib/email";
import { getAdminDb } from "@/lib/firebase-admin";
import { Drip1Welcome } from "@/emails/Drip1Welcome";
import { Drip2Problem } from "@/emails/Drip2Problem";
import { Drip3Validator } from "@/emails/Drip3Validator";
import { Drip4FreeTier } from "@/emails/Drip4FreeTier";
import { Drip5Build } from "@/emails/Drip5Build";

interface DripConfig {
  key: string;
  component: (props: { name?: string; userId?: string; unsubscribeSig?: string }) => React.ReactElement;
  subject: string | ((name?: string) => string);
  preheader: string;
  baseDelayHours: number;
  randomOffsetHours: number;
}

const DRIP_SEQUENCE: DripConfig[] = [
  {
    key: "drip1",
    component: Drip1Welcome,
    subject: "first output in 60 seconds",
    preheader: "Paste, pick platforms, generate.",
    baseDelayHours: 0,
    randomOffsetHours: 0,
  },
  {
    key: "drip2",
    component: Drip2Problem,
    subject: "the part they skip",
    preheader: "Generating content is the easy bit.",
    baseDelayHours: 48,
    randomOffsetHours: 6,
  },
  {
    key: "drip3",
    component: Drip3Validator,
    subject: (name?: string) =>
      name ? `${name}, 2 violations caught` : "2 violations caught",
    preheader: "What the validator actually does to a generation.",
    baseDelayHours: 96,
    randomOffsetHours: 6,
  },
  {
    key: "drip4",
    component: Drip4FreeTier,
    subject: (name?: string) =>
      name ? `${name}, 3 free generations` : "3 free generations",
    preheader: "Here's what I'd do with the first one.",
    baseDelayHours: 144,
    randomOffsetHours: 6,
  },
  {
    key: "drip5",
    component: Drip5Build,
    subject: "6 weeks, no funding",
    preheader: "Why I built this and what's coming next.",
    baseDelayHours: 240,
    randomOffsetHours: 8,
  },
];

function getScheduledAt(baseDelayHours: number, randomOffsetHours: number): string | undefined {
  if (baseDelayHours === 0 && randomOffsetHours === 0) return undefined;
  const offsetMs =
    (baseDelayHours + Math.floor(Math.random() * randomOffsetHours)) * 60 * 60 * 1000;
  return new Date(Date.now() + offsetMs).toISOString();
}

export async function scheduleDripSequence(
  userId: string,
  email: string,
  name?: string
): Promise<void> {
  const canSend = await canSendPromotional(userId);
  if (!canSend) return;

  const messageIds: Record<string, string> = {};

  for (const drip of DRIP_SEQUENCE) {
    const subject =
      typeof drip.subject === "function" ? drip.subject(name) : drip.subject;
    const scheduledAt = getScheduledAt(drip.baseDelayHours, drip.randomOffsetHours);

    const result = await sendEmail({
      to: email,
      subject,
      react: drip.component({ name, userId, unsubscribeSig: signUnsubscribe(userId) }),
      from: DRIP_FROM,
      scheduledAt,
      listUnsubscribeUserId: userId,
    });

    if (result.messageId) {
      messageIds[drip.key] = result.messageId;
    }
  }

  if (Object.keys(messageIds).length > 0) {
    try {
      const db = getAdminDb();
      await db.collection("users").doc(userId).update({
        "dripSequence.scheduledEmailIds": messageIds,
        "dripSequence.scheduledAt": new Date().toISOString(),
      });
    } catch (err) {
      console.error(JSON.stringify({
        level: "error",
        route: "drip",
        code: "DRIP.STORE_IDS_FAILED",
        message: err instanceof Error ? err.message : "unknown",
        userId,
        timestamp: new Date().toISOString(),
      }));
    }
  }
}
