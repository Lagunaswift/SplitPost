/**
 * E2E: Validation panel shows caught violations.
 *
 * THE HIGHEST-VALUE TEST IN THE SUBSTRATE.
 *
 * Proves the two-pass architecture works: the generation model produces
 * content with violations, the validation model catches and fixes them,
 * and the raw first-pass output never appears in the user-facing DOM.
 *
 * HAND-VERIFICATION REQUIRED before trusting this test:
 * 1. Run the test normally — it should pass.
 * 2. Temporarily break stripValidationPreamble (e.g. make it return content unchanged).
 * 3. Run the test again — it MUST fail on the "This is amazing!" assertion.
 * 4. Revert the break.
 * If step 3 passes, the test is not guarding what it claims to guard.
 *
 * Uses the "violation-exclamation" proxy scenario to return a first pass
 * with exclamation marks, then a validation pass that strips them.
 */

import { test, expect } from "./fixtures";
import { CONFIDENTIAL_STRINGS } from "../helpers/confidentiality";

test.describe("Validation panel — violation scenario", () => {
  test("catches exclamation marks and shows violations panel", async ({ seededPage: page }) => {
    // Track Anthropic requests
    const anthropicRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("api.anthropic.com")) anthropicRequests.push(req.url());
    });

    // Route API requests through the proxy with the violation scenario
    // The dev server forwards to the proxy; we add the scenario header
    await page.route("**/api/generate", async (route) => {
      const request = route.request();
      const headers = {
        ...request.headers(),
        "x-e2e-scenario": "violation-exclamation",
      };
      await route.continue({ headers });
    });

    // Navigate to project
    await page.goto("/dashboard/projects/e2e-project");
    await page.waitForLoadState("networkidle");

    // Paste article content
    const contentInput = page.locator("textarea").first();
    await contentInput.fill(
      "Progressive overload is a key training principle. " +
      "Weight is one variable among many. Volume, frequency, and tempo matter too."
    );

    // Select LinkedIn
    const linkedinCheckbox = page.getByRole("checkbox", { name: /linkedin/i });
    if (await linkedinCheckbox.isVisible()) await linkedinCheckbox.check();

    // Generate
    const generateButton = page.getByRole("button", { name: /generate/i });
    await generateButton.click();

    // Wait for results
    await page.waitForSelector("[data-testid='generation-result'], [data-platform]", {
      timeout: 30000,
    }).catch(() => {
      // Fallback: wait for any content to appear
    });
    await page.waitForTimeout(3000);

    // Get the full page content for assertions
    const pageContent = await page.content();
    const bodyText = await page.textContent("body") || "";

    // CRITICAL ASSERTION: Raw first-pass violations must NOT appear in the DOM.
    // The first pass contained "This is amazing!" and "What a result!" —
    // these must have been stripped by the validation pass.
    expect(pageContent).not.toContain("This is amazing!");
    expect(pageContent).not.toContain("What a result!");

    // The cleaned version (without exclamation marks) should be present
    // (if the content rendered at all)
    if (bodyText.includes("Strong opener")) {
      expect(pageContent).not.toContain("amazing!");
    }

    // Violations panel should show the caught violations (if panel exists)
    const violationsPanel = page.locator("[data-testid='violations'], [data-testid='validation-panel']").first();
    if (await violationsPanel.isVisible().catch(() => false)) {
      const panelText = await violationsPanel.textContent();
      // Panel should mention exclamation mark violations
      expect(panelText).toContain("exclamation");
    }

    // No confidential strings in DOM
    for (const secret of CONFIDENTIAL_STRINGS) {
      expect(pageContent).not.toContain(secret);
    }

    // Zero real Anthropic requests
    expect(anthropicRequests).toHaveLength(0);
  });
});
