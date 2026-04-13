/**
 * Upsert roadmap items into Firestore without touching votes.
 *
 * Run with: npx tsx scripts/upsert-roadmap.ts
 *
 * Safe to run repeatedly. Matches on slug (stable identifier).
 * - Existing items: updates title, description, bucket, tier, order,
 *   shippedAt, releasePostUrl. Preserves createdAt and upvoteCount.
 * - New items: creates with upvoteCount = 0.
 * - Removed items (in Firestore but not in local data): logs a warning,
 *   does NOT delete. Remove manually via console if intended.
 */

import { config } from "dotenv";
config({ path: ".env.local" });
import { getAdminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { roadmapItems } from "@/data/roadmap-items";

async function upsert() {
  const db = getAdminDb();
  const collection = db.collection("roadmap_items");

  // Load all existing items, index by slug
  const existingSnap = await collection.get();
  const existingBySlug = new Map<string, { docId: string }>();
  for (const doc of existingSnap.docs) {
    const data = doc.data();
    if (data.slug) {
      existingBySlug.set(data.slug as string, { docId: doc.id });
    }
  }

  const batch = db.batch();
  let created = 0;
  let updated = 0;

  // Track which slugs we process so we can detect orphans
  const processedSlugs = new Set<string>();

  for (const item of roadmapItems) {
    processedSlugs.add(item.slug);

    const existing = existingBySlug.get(item.slug);

    if (existing) {
      // Update — preserve createdAt and upvoteCount
      const ref = collection.doc(existing.docId);
      batch.update(ref, {
        title: item.title,
        description: item.description,
        bucket: item.bucket,
        tier: item.tier,
        order: item.order,
        shippedAt: item.shippedAt ?? null,
        releasePostUrl: item.releasePostUrl ?? null,
      });
      updated++;
    } else {
      // Create new
      const ref = collection.doc();
      batch.set(ref, {
        id: ref.id,
        slug: item.slug,
        title: item.title,
        description: item.description,
        bucket: item.bucket,
        tier: item.tier,
        order: item.order,
        shippedAt: item.shippedAt ?? null,
        releasePostUrl: item.releasePostUrl ?? null,
        createdAt: FieldValue.serverTimestamp(),
        upvoteCount: 0,
      });
      created++;
    }
  }

  await batch.commit();

  // Detect orphans — items in Firestore not in local data
  const orphaned: string[] = [];
  for (const [slug] of existingBySlug) {
    if (!processedSlugs.has(slug)) {
      orphaned.push(slug);
    }
  }

  console.log(`Done: ${created} created, ${updated} updated.`);
  if (orphaned.length > 0) {
    console.log(`\nOrphaned items in Firestore (not in local data, NOT deleted):`);
    for (const slug of orphaned) {
      console.log(`  - ${slug}`);
    }
    console.log(`Remove these manually via Firebase console if intended.`);
  }
}

upsert().catch((err) => {
  console.error(err);
  process.exit(1);
});
