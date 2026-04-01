export interface PatternPreset {
  key: string;
  label: string;
  description: string;
  badExample: string;
  goodExample: string;
}

export const PATTERN_PRESETS: PatternPreset[] = [
  {
    key: "rh",
    label: "Rhetorical question hooks",
    description: "Rhetorical question hooks",
    badExample: "Ever wondered why your content flops?",
    goodExample: "Most content flops for one reason.",
  },
  {
    key: "so",
    label: 'Starting with "So,"',
    description: 'Starting with "So,"',
    badExample: "So, I was thinking about content strategy...",
    goodExample: "Content strategy has a consistency problem.",
  },
  {
    key: "nb",
    label: '"Not X, but Y" constructions',
    description: '"Not X, but Y" constructions',
    badExample: "It\u2019s not about working harder, but working smarter.",
    goodExample: "Working smarter beats working harder.",
  },
  {
    key: "nl",
    label: "Numbered lists for everything",
    description: "Numbered lists for everything",
    badExample: "1. Do this. 2. Then this. 3. Then this.",
    goodExample: "Vary structure \u2014 narrative, single-point, stories.",
  },
  {
    key: "im",
    label: '"Imagine this:" openers',
    description: '"Imagine this:" openers',
    badExample: "Imagine this: a full content calendar.",
    goodExample: "A full content calendar by Monday. That\u2019s repurposing.",
  },
  {
    key: "eq",
    label: "Ending every post with a question",
    description: "Ending every post with a question",
    badExample: "What do you think? Drop your take!",
    goodExample: "Vary endings \u2014 statements land harder.",
  },
  {
    key: "cd",
    label: '"Not X. Not Y. Just Z." countdown',
    description: '"Not X. Not Y. Just Z." countdown pattern',
    badExample: "Not a bug. Not a feature. A fundamental design flaw.",
    goodExample: "It is a design flaw, not a bug or a missing feature.",
  },
  {
    key: "sa",
    label: '"Serves as" dodge',
    description: 'Replacing "is" with pompous alternatives',
    badExample: "The building serves as a reminder of the city\u2019s heritage.",
    goodExample: "The building is a reminder of the city\u2019s heritage.",
  },
  {
    key: "qa",
    label: '"The X? A Y." self-answer',
    description: "Self-posed rhetorical question answered immediately",
    badExample: "The result? Devastating.",
    goodExample: "The result was devastating.",
  },
];
