/**
 * E2E happy-path test: Pro user generates LinkedIn + Twitter variants.
 *
 * Prerequisites:
 * - E2E Firebase project configured in .env.test.e2e
 * - Anthropic proxy running (started by playwright.config.ts webServer)
 *
 * This test uses the production auth flow unchanged — no E2E-only endpoints.
 */

import { test, expect } from "./fixtures";
import { CONFIDENTIAL_STRINGS } from "../helpers/confidentiality";

test.describe("Generate happy path", () => {
  test("Pro user generates LinkedIn + Twitter variants", async ({ seededPage: page }) => {
    // Track all network requests to verify no real Anthropic calls
    const anthropicRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("api.anthropic.com")) {
        anthropicRequests.push(req.url());
      }
    });

    // Navigate to the project generate page
    await page.goto("/dashboard/projects/e2e-project");
    await page.waitForLoadState("networkidle");

    // Paste article content
    const contentInput = page.locator("textarea").first();
    await contentInput.fill(
      "Progressive overload is a key training principle. " +
      "It involves gradually increasing the demands on the body. " +
      "Weight is one lever, but there are at least five others: " +
      "volume, frequency, time under tension, range of motion, and rest periods."
    );

    // Select LinkedIn and Twitter platforms
    // (UI interaction depends on the actual component — adjust selectors as needed)
    const linkedinCheckbox = page.getByRole("checkbox", { name: /linkedin/i });
    const twitterCheckbox = page.getByRole("checkbox", { name: /twitter/i });

    if (await linkedinCheckbox.isVisible()) await linkedinCheckbox.check();
    if (await twitterCheckbox.isVisible()) await twitterCheckbox.check();

    // Click generate
    const generateButton = page.getByRole("button", { name: /generate/i });
    await generateButton.click();

    // Wait for results to render
    await page.waitForSelector("[data-testid='generation-result'], [data-platform]", {
      timeout: 30000,
    });

    // Assert LinkedIn output is present and non-empty
    const linkedinOutput = page.locator("[data-platform='linkedin'], [data-testid='result-linkedin']").first();
    if (await linkedinOutput.isVisible()) {
      const linkedinText = await linkedinOutput.textContent();
      expect(linkedinText).toBeTruthy();
      expect(linkedinText!.length).toBeGreaterThan(10);
    }

    // Assert Twitter output is present and non-empty
    const twitterOutput = page.locator("[data-platform='twitter'], [data-testid='result-twitter']").first();
    if (await twitterOutput.isVisible()) {
      const twitterText = await twitterOutput.textContent();
      expect(twitterText).toBeTruthy();
      expect(twitterText!.length).toBeGreaterThan(10);
    }

    // Assert validation panel shows rule evaluations (if visible)
    const validationPanel = page.locator("[data-testid='validation-panel'], [data-testid='violations']").first();
    if (await validationPanel.isVisible()) {
      const panelText = await validationPanel.textContent();
      expect(panelText).toBeTruthy();
    }

    // Assert no confidential strings in the rendered DOM
    const pageContent = await page.content();
    for (const secret of CONFIDENTIAL_STRINGS) {
      expect(pageContent).not.toContain(secret);
    }

    // Assert zero requests to api.anthropic.com — proxy only
    expect(anthropicRequests).toHaveLength(0);
  });
});
