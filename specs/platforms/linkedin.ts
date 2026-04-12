import { PlatformContract } from "../types";
import { voiceRulesAsForbiddenPatterns } from "../voice-rules";

/**
 * LinkedIn platform contract.
 *
 * Defines what valid LinkedIn output looks like based on the generation
 * prompt in lib/platforms.ts and LinkedIn's platform constraints.
 */
export const LINKEDIN: PlatformContract = {
  platform: "linkedin",
  label: "LinkedIn",

  // LinkedIn API enforces 3000 characters for organic posts.
  // Source: LinkedIn post creation docs + lib/types.ts PLATFORMS maxChars.
  characterLimit: 3000,

  // SplitPost product decision: 1-3 hashtags on final line only.
  // Source: lib/platforms.ts LinkedIn instructions ("1-3 relevant hashtags on the final line only").
  hashtagLimit: 3,

  // LinkedIn preserves line breaks in post rendering.
  // Source: lib/platforms.ts ("Hit return frequently. White space is engagement.").
  lineBreakPolicy: "preserve",

  forbiddenPatterns: [
    // All voice rules apply to LinkedIn
    ...voiceRulesAsForbiddenPatterns(),

    // LinkedIn-specific: no bullet points unless explicitly a list format.
    // Source: lib/platforms.ts ("No bullet points unless the post is explicitly a list format").
    {
      pattern: /^[\s]*[•\-\*]\s/m,
      label: "No bullet points in LinkedIn prose",
      rationale: "LinkedIn prompt: 'No bullet points unless the post is explicitly a list format. Prose outperforms bullets on LinkedIn.'",
    },

    // LinkedIn-specific: first line must not start with "I" or "We".
    // Source: lib/platforms.ts ("Never start with 'I' or 'We'").
    {
      pattern: /^(?:I |We )/,
      label: "First line must not start with 'I' or 'We'",
      rationale: "LinkedIn prompt: 'Never start with \"I\" or \"We\"'",
    },

    // LinkedIn-specific: no hashtags in body text (only on final line).
    // Source: lib/platforms.ts ("No hashtags in the body").
    {
      pattern: /^(?!.*$).*#\w+/m,
      label: "No hashtags in body text",
      rationale: "LinkedIn prompt: 'No hashtags in the body. 1-3 relevant hashtags on the final line only.'",
    },
  ],

  // LinkedIn prompt enforces hook → body → closing structure.
  // Source: lib/platforms.ts ("Line 1 is the hook... Build toward the point... End with a question, a direct CTA, or a strong closing statement").
  requiredStructure: {
    sections: ["hook", "body", "closing"],
    ordered: true,
  },
};
