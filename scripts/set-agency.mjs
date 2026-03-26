// Run with: node scripts/set-agency.mjs
// Updates ALL users in Firestore to agency plan (dev only)

import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, updateDoc, doc } from "firebase/firestore";

const app = initializeApp({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
});

const db = getFirestore(app);
const snap = await getDocs(collection(db, "users"));

for (const d of snap.docs) {
  await updateDoc(doc(db, "users", d.id), { plan: "agency" });
  console.log(`Updated ${d.id} (${d.data().email}) → agency`);
}

console.log("Done.");
process.exit(0);
