import { NextRequest } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { sendEmail } from "@/lib/email";
import { getPostHogServer } from "@/lib/posthog-server";
import { User } from "@/lib/types";

const ALERT_RECIPIENT = "james@splitpost.io";

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return new Response("Unauthorized", { status: 401 });
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const db = getAdminDb();
  const now = new Date();
  const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

  const snapshot = await db
    .collection("users")
    .where("createdAt", ">=", cutoff)
    .get();

  const users = snapshot.docs
    .map((d) => d.data() as User)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const subject = `SplitPost daily signup alert: ${users.length} new user${users.length === 1 ? "" : "s"}`;

  const body = users.length === 0
    ? "No new signups in the last 24 hours."
    : [
        "SplitPost new signups in the last 24 hours",
        "",
        ...users.flatMap((u, i) => [
          `User ${i + 1}`,
          `Email: ${u.email}`,
          `Name: ${u.name || "(none)"}`,
          `Plan: ${u.plan}`,
          `Acquisition source: ${u.acquisitionSource || "direct"}`,
          `Promo code: ${u.promoCode || "(none)"}`,
          `Created: ${u.createdAt}`,
          i < users.length - 1 ? "\n---\n" : "",
        ]),
      ].join("\n");

  const { success, error } = await sendEmail({
    to: ALERT_RECIPIENT,
    subject,
    text: body,
  });

  if (!success) {
    return Response.json({ ok: false, error }, { status: 500 });
  }

  const posthog = getPostHogServer();
  if (posthog) {
    posthog.capture({
      distinctId: "cron:new-user-alert",
      event: "cron.new_user_alert_sent",
      properties: { count: users.length },
    });
  }

  return Response.json({ ok: true, count: users.length });
}
