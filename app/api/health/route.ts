import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase-admin";
import { Redis } from "@upstash/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  const checks: Record<string, "ok" | "error"> = {};

  // Firestore
  try {
    const db = getAdminDb();
    await db.collection("_health").limit(1).get();
    checks.firestore = "ok";
  } catch {
    checks.firestore = "error";
  }

  // Redis
  try {
    const redis = Redis.fromEnv();
    await redis.ping();
    checks.redis = "ok";
  } catch {
    checks.redis = "error";
  }

  const healthy = Object.values(checks).every((v) => v === "ok");
  return NextResponse.json({ status: healthy ? "healthy" : "degraded", checks }, { status: healthy ? 200 : 503 });
}
