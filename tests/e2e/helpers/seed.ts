/**
 * E2E data seeding and cleanup for the test Firebase project.
 * Uses Admin SDK to write/delete docs directly in the E2E Firestore.
 */

import { initializeApp, cert, getApps, App } from "firebase-admin/app";
import { getFirestore, Firestore } from "firebase-admin/firestore";

let e2eDb: Firestore | null = null;
const createdDocs: Array<{ collection: string; id: string }> = [];

function getDb(): Firestore {
  if (e2eDb) return e2eDb;

  const apps = getApps();
  const app = apps.find((a) => a.name === "e2e") || apps[0];
  if (!app) {
    throw new Error("E2E Firebase app not initialized. Call auth helper first.");
  }
  e2eDb = getFirestore(app);
  return e2eDb;
}

/**
 * Seed a document and track it for cleanup.
 */
export async function seedDoc(
  collection: string,
  id: string,
  data: Record<string, unknown>,
): Promise<void> {
  const db = getDb();
  await db.collection(collection).doc(id).set(data);
  createdDocs.push({ collection, id });
}

/**
 * Seed the standard E2E test user (Pro plan) and project.
 */
export async function seedTestData(uid: string = "e2e-test-user"): Promise<void> {
  const now = new Date().toISOString();

  await seedDoc("users", uid, {
    id: uid,
    email: "e2e@splitpost-test.com",
    name: "E2E Test User",
    plan: "pro",
    generationsUsed: 0,
    billingPeriodStart: now,
    createdAt: now,
    defaultWorkspaceId: `ws_${uid}`,
  });

  await seedDoc("workspaces", `ws_${uid}`, {
    id: `ws_${uid}`,
    name: "E2E Workspace",
    ownerId: uid,
    members: [{ userId: uid, email: "e2e@splitpost-test.com", name: "E2E", role: "owner", joinedAt: now }],
    memberIds: [uid],
    createdAt: now,
  });

  await seedDoc("projects", "e2e-project", {
    id: "e2e-project",
    userId: uid,
    name: "E2E Test Project",
    description: "Project for E2E testing",
    websiteUrl: "",
    platforms: [
      { platformId: "linkedin", voiceNotes: "" },
      { platformId: "twitter", voiceNotes: "" },
      { platformId: "instagram", voiceNotes: "" },
    ],
    pillars: [
      { id: "pillar-1", label: "Training Science", hint: "Evidence-based training" },
    ],
    voice: {
      toneDescription: "Direct, evidence-based, no-nonsense",
      authorityModel: "practitioner sharing experience",
      formality: "conversational",
      person: "first",
      contractions: true,
      emojiUse: "never",
      exclamationMarks: "never",
      hashtagStyle: "end-only",
      boldEmphasis: false,
      sentenceStyle: { usesLists: false },
      sentencePatternsBanned: [],
      vocabularyBanned: [],
      vocabularyPreferred: [],
      uniqueConstraints: [],
      proofFormat: "",
      ctaStyle: "",
    },
    createdAt: now,
  });
}

/**
 * Remove all docs created during the test run.
 */
export async function cleanup(): Promise<void> {
  const db = getDb();
  for (const { collection, id } of createdDocs) {
    try {
      await db.collection(collection).doc(id).delete();
    } catch {
      // Best-effort cleanup
    }
  }
  createdDocs.length = 0;
}
