/**
 * Playwright test fixtures for SplitPost E2E tests.
 *
 * E2E auth is not yet wired. These fixtures handle Firestore seeding
 * and cleanup via the Admin SDK. Auth setup is a TODO — see phase 6/7
 * docs for the intended storage state approach.
 *
 * Firestore seeding uses the Admin SDK via the E2E Firebase project.
 */

import { test as base, expect } from "@playwright/test";
import { getE2eApp } from "./helpers/auth";
import { seedTestData, cleanup } from "./helpers/seed";

const E2E_USER_UID = process.env.E2E_USER_UID || "e2e-test-user";

type SplitPostFixtures = {
  seededPage: ReturnType<typeof base.extend> extends infer T ? T : never;
};

export const test = base.extend<SplitPostFixtures>({
  seededPage: async ({ page }, use) => {
    // Initialize E2E Firebase app (includes production safety guard)
    getE2eApp();

    // Seed test data (user, workspace, project)
    await seedTestData(E2E_USER_UID);

    // TODO: auth not yet wired — page is not authenticated.
    // When E2E auth is implemented, the page will start signed in
    // via Playwright storage state reuse.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page as unknown as SplitPostFixtures["seededPage"]);

    // Cleanup after the test
    await cleanup();
  },
});

export { expect };
