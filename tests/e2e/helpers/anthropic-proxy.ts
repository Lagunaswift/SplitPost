/**
 * Local proxy server that intercepts Anthropic API calls during E2E tests.
 * Returns canned responses from tests/fixtures/platforms/.
 * Supports a scenario selector via X-E2E-Scenario header.
 *
 * Usage: tsx tests/e2e/helpers/anthropic-proxy.ts
 * Listens on ANTHROPIC_PROXY_PORT (default 4100).
 *
 * Scenario selector:
 *   Set the X-E2E-Scenario header on the request to the dev server,
 *   which forwards it to this proxy. Supported scenarios:
 *
 *   - "default" (or no header): clean validated output, no violations
 *   - "violation-exclamation": first pass contains exclamation marks,
 *     second pass (validation) strips them. Returns a VIOLATIONS block.
 *   - "voice-extraction": returns a JSON voice profile
 *   - "rate-limited": returns 429
 */

import http from "http";

const PORT = parseInt(process.env.ANTHROPIC_PROXY_PORT || "4100", 10);

// Track the current scenario per-request via a global that the proxy reads
let activeScenario = "default";
let callCount = 0;

function getScenarioResponse(body: string, scenario: string): { status: number; body: string } {
  callCount++;

  if (scenario === "rate-limited") {
    return {
      status: 429,
      body: JSON.stringify({
        type: "error",
        error: { type: "rate_limit_error", message: "Rate limited" },
      }),
    };
  }

  try {
    const parsed = JSON.parse(body);
    const userMsg = parsed.messages?.[0]?.content || "";
    const isValidation = Array.isArray(parsed.system) && parsed.system.some(
      (s: { text?: string }) => s.text?.includes("copy editor")
    );

    let content: string;

    if (scenario === "violation-exclamation") {
      if (isValidation) {
        // Validation pass: returns cleaned content + violation report
        content = `Strong opener for LinkedIn.

Body paragraph with real value for the reader.

Closing statement that drives action.

#testing

[VIOLATIONS]
- ORIGINAL: "This is amazing!" → FIXED: "This is amazing." (RULE: exclamation mark)
- ORIGINAL: "What a result!" → FIXED: "What a result." (RULE: exclamation mark)`;
      } else {
        // Generation pass: deliberately includes violations
        content = `This is amazing! A post about training.

Body paragraph with real value! What a result!

Closing statement that drives action.

#testing`;
      }
    } else if (scenario === "voice-extraction") {
      content = JSON.stringify({
        toneDescription: "Direct and evidence-based",
        authorityModel: "Practitioner sharing experience",
        formality: "conversational",
        person: "first",
        contractions: true,
        emojiUse: "never",
        emojiInCopy: false,
        boldEmphasis: false,
        exclamationMarks: "never",
        hashtagStyle: "none",
        vocabularyPreferred: ["evidence", "data", "specific"],
        vocabularyBanned: ["leverage", "utilize"],
        sentencePatternsBanned: [],
        ctaStyle: "Direct question",
        proofFormat: "Citing research",
        uniqueConstraints: [],
        sourceSnippets: {
          toneDescription: "sample text",
        },
      });
    } else {
      // Default scenario
      if (isValidation) {
        content = "Validated content for E2E testing.\n\n[VIOLATIONS]\nNONE";
      } else if (userMsg.includes("linkedin")) {
        content = "Strong opener for LinkedIn.\n\nBody paragraph with real value for the reader.\n\nClosing statement that drives action.\n\n#testing";
      } else if (userMsg.includes("twitter") || userMsg.includes("Twitter")) {
        content = "Progressive overload has five variables most people ignore. Weight is just one of them.";
      } else {
        content = "Generated content for E2E testing purposes. Clean and valid output.";
      }
    }

    return {
      status: 200,
      body: JSON.stringify({
        id: `msg_e2e_${scenario}_${callCount}`,
        type: "message",
        role: "assistant",
        model: "proxy-model",
        stop_reason: "end_turn",
        content: [{ type: "text", text: content }],
        usage: {
          input_tokens: 500,
          output_tokens: 200,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
        },
      }),
    };
  } catch {
    return {
      status: 200,
      body: JSON.stringify({
        id: "msg_e2e_error",
        type: "message",
        role: "assistant",
        model: "proxy-model",
        stop_reason: "end_turn",
        content: [{ type: "text", text: "Proxy fallback response." }],
        usage: { input_tokens: 0, output_tokens: 0 },
      }),
    };
  }
}

const server = http.createServer((req, res) => {
  // Read scenario from header (set by test via page.route or request headers)
  const scenario = (req.headers["x-e2e-scenario"] as string) || "default";
  activeScenario = scenario;

  let body = "";
  req.on("data", (chunk) => { body += chunk; });
  req.on("end", () => {
    const response = getScenarioResponse(body, activeScenario);
    res.writeHead(response.status, {
      "Content-Type": "application/json",
      "x-proxy": "anthropic-e2e",
      "x-scenario": activeScenario,
    });
    res.end(response.body);
  });
});

server.listen(PORT, () => {
  console.log(`[anthropic-proxy] Listening on port ${PORT} (scenario selector enabled)`);
});
