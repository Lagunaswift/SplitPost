import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { getAdminDb } from "@/lib/firebase-admin";
import { apiError, apiSuccess } from "@/lib/api-error";
import { getPostHogServer } from "@/lib/posthog-server";

export async function POST(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const user = await getUser(userId);
  if (!user) {
    return apiError({ error: "Account not found.", code: "USER.NOT_FOUND", status: 404 });
  }

  if (user.plan !== "free") {
    return apiError({ error: "Trial is only available for free plan users.", code: "TRIAL.NOT_FREE", status: 400 });
  }

  if (user.trial) {
    return apiError({ error: "You have already used your free trial.", code: "TRIAL.ALREADY_USED", status: 400 });
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  await getAdminDb().collection("users").doc(userId).update({
    trial: {
      plan: "pro",
      startedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      generationsUsed: 0,
      generationsCap: 5,
      converted: false,
    },
  });

  getPostHogServer()?.capture({
    distinctId: userId,
    event: "trial.activated",
    properties: { plan: "pro", expiresAt: expiresAt.toISOString() },
  });

  // Send trial activation email (fire-and-forget — trial is already active)
  try {
    const { sendEmail } = await import("@/lib/email");
    const { TrialActivatedEmail } = await import("@/emails/TrialActivated");
    const result = await sendEmail({
      to: user.email,
      subject: "Your 7-day Pro trial is active",
      react: TrialActivatedEmail({
        name: user.name || undefined,
        expiresAt: expiresAt.toLocaleDateString("en-GB", {
          day: "numeric", month: "long", year: "numeric",
        }),
      }),
    });
    if (!result.success) {
      console.error(JSON.stringify({
        level: "error",
        route: "trial/activate",
        code: "EMAIL.TRIAL_ACTIVATED_FAILED",
        message: result.error,
        userId,
      }));
    }
  } catch (err) {
    console.error(JSON.stringify({
      level: "error",
      route: "trial/activate",
      code: "EMAIL.TRIAL_ACTIVATED_FAILED",
      message: err instanceof Error ? err.message : "unknown",
      userId,
    }));
  }

  return apiSuccess({ ok: true, expiresAt: expiresAt.toISOString() });
}
