import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { sendEmail } from "@/lib/email";
import { WelcomeEmail } from "@/emails/Welcome";
import { apiError } from "@/lib/api-error";
import { logError } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const user = await getUser(userId);
  if (!user) return new Response(null, { status: 404 });

  const result = await sendEmail({
    to: user.email,
    subject: "Your SplitPost account is ready",
    react: WelcomeEmail({ name: user.name }),
  });

  if (!result.success) {
    logError("email/welcome", "EMAIL.WELCOME_FAILED", new Error(result.error ?? "Send failed"), { userId });
    return apiError({ error: "Could not send welcome email.", code: "EMAIL.WELCOME_FAILED", status: 500 });
  }

  return Response.json({ ok: true });
}
