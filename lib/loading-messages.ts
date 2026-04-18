// ── Two-pass generation ───────────────────────────────────────────────────

export const GENERATION_MESSAGES = [
  "Passing to Opus...",
  "Reading your voice profile...",
  "Applying your constraints...",
  "Generating platform variants...",
  "Adapting tone for each channel...",
  "Shaping the narrative arc...",
  "Working the hook...",
  "Cutting the filler...",
  "Running validation pass...",
  "Checking for violations...",
  "Enforcing voice rules...",
  "Cross-checking character limits...",
  "Making it sound like you...",
  "Polishing the output...",
  "Almost there...",
  "Finalising output...",
];

/**
 * Build context-aware generation messages from the user's actual content.
 * Falls back to GENERATION_MESSAGES if inputs are too sparse.
 */
export function buildGenerationMessages(opts: {
  pillarLabel?: string;
  platforms?: string[];
  masterContentSnippet?: string;
}): string[] {
  const { pillarLabel, platforms = [], masterContentSnippet } = opts;

  const messages: string[] = [];

  // Phase 1: Content intake
  if (masterContentSnippet && masterContentSnippet.length > 30) {
    const firstLine = masterContentSnippet.split(/[.\n]/)[0]?.trim();
    if (firstLine && firstLine.length > 10 && firstLine.length < 80) {
      messages.push(`Reading "${firstLine}..."`);
    } else {
      messages.push("Reading your master content...");
    }
  } else {
    messages.push("Reading your master content...");
  }

  // Phase 2: Voice
  messages.push("Loading your voice rules...");

  // Phase 3: Pillar context
  if (pillarLabel) {
    messages.push(`Applying your ${pillarLabel.toLowerCase()} framework...`);
  } else {
    messages.push("Applying your constraints...");
  }

  // Phase 4: Platform-specific
  if (platforms.length === 1) {
    messages.push(`Drafting for ${formatPlatform(platforms[0])}...`);
  } else if (platforms.length <= 3) {
    messages.push(`Drafting for ${platforms.map(formatPlatform).join(", ")}...`);
  } else {
    messages.push(`Drafting across ${platforms.length} platforms...`);
  }

  // Phase 5: Craft
  messages.push("Shaping the hook...");
  messages.push("Cutting the filler...");

  // Phase 6: Validation
  messages.push("Running voice validation...");
  messages.push("Checking for banned phrases...");
  messages.push("Rewriting flagged spans...");

  // Phase 7: Polish
  if (platforms.some((p) => p.includes("instagram"))) {
    messages.push("Structuring carousel slides...");
  }
  messages.push("Cross-checking character limits...");
  messages.push("Making it sound like you...");
  messages.push("Polishing the output...");

  return messages;
}

function formatPlatform(id: string): string {
  const map: Record<string, string> = {
    instagram: "Instagram",
    "instagram-carousel": "Instagram carousel",
    linkedin: "LinkedIn",
    twitter: "X",
    "twitter-thread": "X thread",
    reddit: "Reddit",
    tiktok: "TikTok",
    threads: "Threads",
    facebook: "Facebook",
    "instagram-story": "Instagram Stories",
    "instagram-reel": "Instagram Reels",
  };
  return map[id] ?? id;
}

// ── Voice extraction (pasted content) ────────────────────────────────────

export const VOICE_EXTRACTION_MESSAGES = [
  "Reading your writing samples...",
  "Finding the patterns...",
  "Mapping the vocabulary...",
  "Identifying what you never say...",
  "Building your constraint set...",
  "Almost there...",
];

// ── Website fetch + voice extraction ─────────────────────────────────────

export const WEBSITE_FETCH_MESSAGES = [
  "Fetching your homepage...",
  "Stripping the noise...",
  "Reading your brand copy...",
  "Extracting voice signals...",
  "Mapping what we found...",
  "Building the profile...",
];

// ── Project creation (saving to Firestore) ────────────────────────────────

export const PROJECT_SAVING_MESSAGES = [
  "Saving your voice profile...",
  "Locking in the constraints...",
  "Setting up your project...",
  "Storing your pillars...",
  "Nearly ready...",
];

// ── Pillar structure generation — generic fallback ────────────────────────

export const PILLAR_STRUCTURE_GENERIC_MESSAGES = [
  "Thinking about your pillar...",
  "Building the content structure...",
  "Mapping out the post shape...",
  "Defining the narrative arc...",
  "Almost there...",
];

// ── Pillar structure generation — context-appropriate by label ────────────
// Key: lowercase pillar label. Value: message array.
// Falls back to PILLAR_STRUCTURE_GENERIC_MESSAGES if no match.

export const PILLAR_STRUCTURE_MESSAGES: Record<string, string[]> = {

  // ── Coffee / hospitality ──
  "brew guides": [
    "Pulling the perfect shot of structure...",
    "Dialling in the content grind...",
    "Letting the extraction settle...",
    "Timing the pour...",
    "Almost filtered through...",
  ],
  "origin story": [
    "Tracing the roots...",
    "Finding where it all began...",
    "Sourcing the narrative...",
    "Brewing up the backstory...",
  ],
  "community spotlight": [
    "Gathering the community...",
    "Finding the right faces...",
    "Connecting the dots...",
    "Bringing people into frame...",
  ],
  "sourcing transparency": [
    "Following the supply chain...",
    "Tracing the origin...",
    "Finding the story behind the bean...",
    "Making transparency tangible...",
  ],
  "behind the bar": [
    "Pulling back the portafilter...",
    "Showing the messy prep...",
    "Getting behind the scenes...",
    "Making the invisible visible...",
  ],
  "seasonal menu": [
    "Reading the season...",
    "Finding what's fresh...",
    "Mapping the flavour story...",
    "Crafting the reveal...",
  ],

  // ── Content strategy pillars ──
  "myth-bust": [
    "Challenging the assumption...",
    "Finding the counter-evidence...",
    "Sharpening the argument...",
    "Setting the record straight...",
    "Making the correction land...",
  ],
  "case study": [
    "Reviewing the results...",
    "Mapping the before and after...",
    "Building the story arc...",
    "Finding the concrete detail...",
    "Closing on the lesson...",
  ],
  "behind the scenes": [
    "Pulling back the curtain...",
    "Finding the real story...",
    "Showing the messy middle...",
    "Getting candid...",
    "Making the invisible visible...",
  ],
  "hot take": [
    "Sharpening the opinion...",
    "Finding the bold angle...",
    "Steeling the argument...",
    "Making it stick...",
    "No hedging allowed...",
  ],
  "how-to": [
    "Breaking it into steps...",
    "Mapping the process...",
    "Finding the common mistakes...",
    "Making it actionable...",
    "Writing the manual...",
  ],
  "lesson learned": [
    "Sitting with what went wrong...",
    "Finding the honest angle...",
    "Turning the mistake into the lesson...",
    "Making it specific...",
    "Ending on the takeaway...",
  ],
  "industry news": [
    "Reading the signals...",
    "Finding your angle on the news...",
    "Turning information into opinion...",
    "Making it relevant to your audience...",
  ],
  "personal story": [
    "Dropping into the scene...",
    "Finding the emotional truth...",
    "Building toward the point...",
    "Making it land...",
    "Earning the insight...",
  ],
  "data breakdown": [
    "Crunching the structure...",
    "Finding the surprising number...",
    "Drawing out the implication...",
    "Making the data meaningful...",
    "Turning stats into story...",
  ],
  "audience q&a": [
    "Finding the real question...",
    "Writing the straight answer...",
    "Adding the nuance...",
    "Making it quotable...",
  ],
  "curated resource": [
    "Reviewing the resource...",
    "Finding your specific take...",
    "Working out who this is for...",
    "Writing the recommendation...",
  ],

  // ── Agency / SaaS / B2B ──
  "client win": [
    "Finding the concrete result...",
    "Mapping the before and after...",
    "Earning the brag...",
    "Closing on the proof...",
  ],
  "process breakdown": [
    "Mapping the workflow...",
    "Breaking it into steps...",
    "Finding the decision points...",
    "Making it replicable...",
  ],
  "tool review": [
    "Stress-testing the opinion...",
    "Finding what actually matters...",
    "Being honest about the gaps...",
    "Writing the verdict...",
  ],
  "founder update": [
    "Finding the honest angle...",
    "Deciding what to share...",
    "Making it personal not promotional...",
    "Closing with intent...",
  ],
  "thought leadership": [
    "Staking the position...",
    "Building the argument...",
    "Finding the evidence...",
    "Making it defensible...",
  ],

  // ── Fitness / wellness ──
  "workout of the week": [
    "Programming the session...",
    "Finding the coaching cue...",
    "Building the structure...",
    "Making it actionable...",
  ],
  "nutrition tip": [
    "Cutting through the noise...",
    "Finding the practical angle...",
    "Making it usable...",
    "Avoiding the clichés...",
  ],
  "client transformation": [
    "Finding the human story...",
    "Mapping the journey...",
    "Earning the result...",
    "Closing on the proof...",
  ],

  // ── Fashion / lifestyle ──
  "outfit breakdown": [
    "Laying out the look...",
    "Finding the key piece...",
    "Building the composition...",
    "Making it shoppable...",
  ],
  "style tips": [
    "Picking the rule worth breaking...",
    "Finding the specific advice...",
    "Making it practical...",
    "Closing with the key insight...",
  ],
};

// Helper — returns the right messages for a given pillar label
export function getPillarMessages(label: string): string[] {
  const key = label.toLowerCase().trim();
  return PILLAR_STRUCTURE_MESSAGES[key] ?? PILLAR_STRUCTURE_GENERIC_MESSAGES;
}

// ── AI-suggested pillars generation ──────────────────────────────────────

export const PILLAR_SUGGESTIONS_MESSAGES = [
  "Reading your brand...",
  "Thinking about your audience...",
  "Finding the right angles...",
  "Generating suggestions...",
  "Tailoring to your voice...",
];

// ── Blog generation ──────────────────────────────────────────────────────

export const BLOG_OUTLINE_MESSAGES = [
  "Planning the structure...",
  "Mapping the argument...",
  "Building the outline...",
];

export const BLOG_DRAFT_MESSAGES = [
  "Writing the first draft...",
  "Building each section...",
  "Working through the argument...",
  "Getting the voice right...",
  "Nearly there...",
];

export const BLOG_VALIDATION_MESSAGES = [
  "Checking voice rules...",
  "Catching violations...",
  "Cleaning up the draft...",
];

// ── Voice audit ───────────────────────────────────────────────────────────

export const VOICE_AUDIT_MESSAGES = [
  "Comparing your writing to your profile...",
  "Looking for gaps...",
  "Checking the constraints...",
  "Finding what's missing...",
  "Building the audit report...",
];
