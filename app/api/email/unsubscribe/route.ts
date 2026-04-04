import { NextRequest } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";

export async function GET(request: NextRequest) {
  const uid = request.nextUrl.searchParams.get("uid");
  const type = request.nextUrl.searchParams.get("type");

  if (!uid || type !== "promotions") {
    return new Response("Invalid request.", { status: 400 });
  }

  try {
    const db = getAdminDb();
    await db.collection("users").doc(uid).update({
      "emailPrefs.promotions": false,
    });

    return new Response(
      `<!DOCTYPE html>
      <html><head><title>Unsubscribed</title></head>
      <body style="font-family: 'Segoe UI', Arial, sans-serif; background: #FAF7F5; display: flex; justify-content: center; padding: 80px 24px;">
        <div style="max-width: 400px; text-align: center;">
          <h1 style="font-family: Georgia, serif; color: #1E2A3A; font-size: 24px; font-weight: normal;">Unsubscribed</h1>
          <p style="color: #5E6D82; font-size: 15px; line-height: 24px; margin-top: 12px;">
            You will not receive promotional emails from SplitPost. Service emails (account confirmations, limit notifications) will still be sent.
          </p>
          <a href="https://splitpost.io/dashboard" style="color: #C47A8A; text-decoration: underline; font-size: 14px;">Back to dashboard</a>
        </div>
      </body></html>`,
      { headers: { "Content-Type": "text/html" }, status: 200 }
    );
  } catch {
    return new Response("Something went wrong.", { status: 500 });
  }
}
