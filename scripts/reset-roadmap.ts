/**
 * DESTRUCTIVE: Reset roadmap items in Firestore.
 *
 * Run with: npx tsx scripts/reset-roadmap.ts
 *
 * This script DELETES all existing roadmap items and their votes,
 * then reseeds from data/roadmap-items.ts. All user votes are lost.
 *
 * Only run this on a fresh collection or when you explicitly want
 * to reset all vote data. For post-launch item updates, edit items
 * directly in the Firebase console or write a migration script.
 */

import { config } from "dotenv";
config({ path: ".env.local" });
import { createInterface } from "readline";
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { roadmapItems } from "@/data/roadmap-items";

async function confirm(): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(
      "\n⚠️  This will DELETE all roadmap items and votes.\n   Type RESET to continue: ",
      (answer) => {
        rl.close();
        resolve(answer.trim() === "RESET");
      },
    );
  });
}

async function clearCollection(collectionPath: string) {
  const db = getAdminDb();
  const snap = await db.collection(collectionPath).get();
  if (snap.empty) return;

  const batch = db.batch();
  for (const doc of snap.docs) {
    batch.delete(doc.ref);
  }
  await batch.commit();
  console.log(`Cleared ${snap.size} documents from ${collectionPath}`);
}

async function seed() {
  const confirmed = await confirm();
  if (!confirmed) {
    console.log("Aborted.");
    process.exit(0);
  }

  const db = getAdminDb();

  await clearCollection("roadmap_votes");
  await clearCollection("roadmap_items");

  const batch = db.batch();
  const collection = db.collection("roadmap_items");

  for (const item of roadmapItems) {
    const docRef = collection.doc();
    batch.set(docRef, {
      ...item,
      id: docRef.id,
      createdAt: FieldValue.serverTimestamp(),
      upvoteCount: 0,
    });
  }

  await batch.commit();
  console.log(`Seeded ${roadmapItems.length} roadmap items`);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
