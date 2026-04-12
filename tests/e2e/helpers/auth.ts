/**
 * E2E auth helper.
 *
 * Currently: initializes the E2E Firebase Admin app for Firestore seeding.
 * Auth is not yet wired — E2E specs are scaffolded but unverified.
 * See phase 6/7 docs for the intended approach (storage state reuse).
 */

import { initializeApp, cert, getApps, App } from "firebase-admin/app";

const PRODUCTION_PROJECT_ID = "prism-27f87";

let e2eApp: App | null = null;

/**
 * Initialize the E2E Firebase Admin app.
 * Used for seeding Firestore docs.
 * Includes production safety guard.
 */
export function getE2eApp(): App {
  if (e2eApp) return e2eApp;
  if (getApps().length > 0) {
    e2eApp = getApps()[0];
    return e2eApp;
  }

  const projectId = process.env.E2E_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error(
      "E2E_FIREBASE_PROJECT_ID is not set. Create .env.test.e2e from .env.test.e2e.example."
    );
  }

  if (projectId === PRODUCTION_PROJECT_ID) {
    throw new Error(
      `FATAL: E2E_FIREBASE_PROJECT_ID is "${projectId}" which matches the production project. ` +
      `E2E tests must NEVER run against production.`
    );
  }

  const serviceAccount = process.env.E2E_FIREBASE_SERVICE_ACCOUNT;
  if (!serviceAccount) {
    throw new Error(
      "E2E_FIREBASE_SERVICE_ACCOUNT is not set. Add the E2E service account JSON to .env.test.e2e."
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(serviceAccount);
  } catch {
    throw new Error("E2E_FIREBASE_SERVICE_ACCOUNT is not valid JSON.");
  }

  e2eApp = initializeApp({ credential: cert(parsed) }, "e2e");
  return e2eApp;
}
