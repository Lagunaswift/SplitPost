import { NextRequest } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getUser } from "@/lib/db-admin";
import { sendEmail } from "@/lib/email";
import { WelcomeEmail } from "@/emails/Welcome";

export async function POST(request: NextRequest) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const user = await getUser(userId);
  if (!user) return new Response(null, { status: 404 });

  sendEmail({
    to: user.email,
    subject: "Your SplitPost account is ready",
    react: WelcomeEmail({ name: user.name }),
  });

  return Response.json({ ok: true });
}
