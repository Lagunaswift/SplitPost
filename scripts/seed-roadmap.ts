/**
 * Seed roadmap items into Firestore.
 *
 * Run with: npx tsx scripts/seed-roadmap.ts
 *
 * Idempotent: clears existing roadmap_items before writing.
 * Does NOT touch votes — run only on a fresh collection or when you're OK
 * resetting vote counts.
 */

import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { roadmapItems } from "@/data/roadmap-items";

async function clearCollection(collectionPath: string) {
  const db = getAdminDb();
  const snap = await db.collection(collectionPath).get();
  if (snap.empty) return;

  const batch = db.batch();
  for (const doc of snap.docs) {
    // Delete votes subcollection first
    const votes = await doc.ref.collection("votes").get();
    for (const vote of votes.docs) {
      batch.delete(vote.ref);
    }
    batch.delete(doc.ref);
  }
  await batch.commit();
  console.log(`Cleared ${snap.size} existing roadmap items`);
}

async function seed() {
  const db = getAdminDb();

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
