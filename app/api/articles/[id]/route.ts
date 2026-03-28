import { NextRequest, NextResponse } from "next/server";
import { verifyAuthToken, unauthorisedResponse } from "@/lib/auth-server";
import { getAdminDb } from "@/lib/firebase-admin";
import { apiError } from "@/lib/api-error";

export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const userId = await verifyAuthToken(request);
  if (!userId) return unauthorisedResponse();

  const { id } = await props.params;

  const adminDb = getAdminDb();
  const docRef = adminDb.collection("articles").doc(id);
  const snap = await docRef.get();

  if (!snap.exists) {
    return apiError({ error: "Article not found.", code: "PROJECT.NOT_FOUND", status: 404 });
  }

  const data = snap.data();
  if (data?.userId !== userId) {
    return apiError({ error: "Article not found.", code: "PROJECT.NOT_FOUND", status: 404 });
  }

  await docRef.delete();
  return NextResponse.json({ ok: true });
}
