// ── Awareness Phases ────────────────────────────────────────────────────

export type AwarenessPhase =
  | "problem_unaware"
  | "problem_aware"
  | "solution_aware"
  | "product_aware"
  | "most_aware";

export interface AwarenessPhaseConfig {
  id: AwarenessPhase;
  label: string;
  description: string;
  budgetGuide: string;
  hookExample: string;
}

export const AWARENESS_PHASES: AwarenessPhaseConfig[] = [
  {
    id: "problem_unaware",
    label: "Problem Unaware",
    description: "They don't know they have a problem. Educate first. Provoke curiosity.",
    budgetGuide: "10%",
    hookExample: "Why you're always tired (and what your gut has to do with it)",
  },
  {
    id: "problem_aware",
    label: "Problem Aware",
    description: "They feel the pain. Don't add more fear. Offer a way out.",
    budgetGuide: "40%",
    hookExample: "Is your gut health behind your fatigue?",
  },
  {
    id: "solution_aware",
    label: "Solution Aware",
    description: "They're comparing options. Show why you win.",
    budgetGuide: "30%",
    hookExample: "This gut supplement vs. everything else you've tried",
  },
  {
    id: "product_aware",
    label: "Product Aware",
    description: "They know you. Handle objections. Deepen desire.",
    budgetGuide: "15%",
    hookExample: "The gut supplement that sold out 5 times in a row.",
  },
  {
    id: "most_aware",
    label: "Most Aware",
    description: "They're ready to buy. Give them a reason to act today.",
    budgetGuide: "5%",
    hookExample: "Trusted by 100k+. 20% off right now.",
  },
];

// ── Trigger Categories ──────────────────────────────────────────────────

export interface EmotionalTrigger {
  id: string;
  label: string;
  description: string;
}

export interface TriggerCategory {
  id: string;
  label: string;
  subtitle: string;
  icon: string;
  triggers: EmotionalTrigger[];
  bestPhases: AwarenessPhase[];
  insight: string;
}

export const TRIGGER_CATEGORIES: TriggerCategory[] = [
  {
    id: "negative_push",
    label: "Negative Push",
    subtitle: "Push away from pain",
    icon: "↓",
    triggers: [
      { id: "fear", label: "Fear", description: "Activate awareness of a threat they haven't considered" },
      { id: "pain", label: "Pain", description: "Name the pain they're already feeling" },
      { id: "frustration", label: "Frustration", description: "Validate the frustration they experience with current solutions" },
      { id: "shame", label: "Shame", description: "Highlight a gap between who they are and who they want to be" },
      { id: "anxiety", label: "Anxiety", description: "Surface the worry they're pushing down" },
      { id: "disgust", label: "Disgust", description: "Create rejection of the status quo" },
      { id: "regret", label: "Regret", description: "Frame inaction as something they'll look back on" },
    ],
    bestPhases: ["problem_unaware", "problem_aware"],
    insight: "Use sparingly. Overuse creates banner blindness and brand aversion.",
  },
  {
    id: "positive_pull",
    label: "Positive Pull",
    subtitle: "Pull toward desire",
    icon: "↑",
    triggers: [
      { id: "desire", label: "Desire", description: "Paint the outcome they want" },
      { id: "hope", label: "Hope", description: "Show that change is possible" },
      { id: "excitement", label: "Excitement", description: "Build anticipation for what's coming" },
      { id: "relief", label: "Relief", description: "Promise the end of a specific struggle" },
      { id: "pride", label: "Pride", description: "Let them see themselves succeeding" },
      { id: "joy", label: "Joy", description: "Associate your solution with a positive feeling" },
      { id: "optimism", label: "Optimism", description: "Frame the future as better than the present" },
    ],
    bestPhases: ["problem_aware", "solution_aware"],
    insight: "The most underused category. Brands forget people want to feel good.",
  },
  {
    id: "identity_status",
    label: "Identity & Status",
    subtitle: "How they see themselves",
    icon: "◆",
    triggers: [
      { id: "status", label: "Status", description: "Position the product as a status marker" },
      { id: "prestige", label: "Prestige", description: "Appeal to their desire for recognition" },
      { id: "empowerment", label: "Empowerment", description: "Make them feel capable and in control" },
      { id: "belonging", label: "Belonging", description: "Show them they're part of a group" },
      { id: "exclusivity", label: "Exclusivity", description: "Frame access as limited or earned" },
      { id: "rebellion", label: "Rebellion", description: "Position against the mainstream" },
      { id: "aspiration", label: "Aspiration", description: "Connect to who they want to become" },
    ],
    bestPhases: ["solution_aware", "product_aware"],
    insight: "Premium and lifestyle brands live here. Under-index and you get commoditised.",
  },
  {
    id: "cognitive",
    label: "Cognitive",
    subtitle: "Mental shortcuts",
    icon: "?",
    triggers: [
      { id: "curiosity", label: "Curiosity", description: "Open a loop they need to close" },
      { id: "myth", label: "Myth", description: "Challenge something they assumed was true" },
      { id: "shock", label: "Shock", description: "Lead with something unexpected" },
      { id: "surprise", label: "Surprise", description: "Subvert their expectation" },
      { id: "contrast", label: "Contrast", description: "Show the gap between expectation and reality" },
      { id: "novelty", label: "Novelty", description: "Present something they haven't seen before" },
      { id: "confusion", label: "Confusion", description: "Create a knowledge gap they want to fill" },
    ],
    bestPhases: ["problem_unaware", "problem_aware"],
    insight: "Best for cold audiences. Opens the loop and makes them lean in.",
  },
  {
    id: "trust_safety",
    label: "Trust & Safety",
    subtitle: "Reduce perceived risk",
    icon: "✓",
    triggers: [
      { id: "security", label: "Security", description: "Reduce perceived risk of trying something new" },
      { id: "authority", label: "Authority", description: "Leverage credentials, expertise, or track record" },
      { id: "social-proof", label: "Social Proof", description: "Show that others have already chosen this" },
      { id: "familiarity", label: "Familiarity", description: "Connect to something they already trust" },
      { id: "transparency", label: "Transparency", description: "Show the process, ingredients, or reasoning" },
      { id: "reassurance", label: "Reassurance", description: "Address the objection before they raise it" },
    ],
    bestPhases: ["product_aware", "most_aware"],
    insight: "The closer to purchase, the more this matters. Never skip it bottom-funnel.",
  },
  {
    id: "urgency_loss",
    label: "Urgency & Loss",
    subtitle: "Fear of missing out",
    icon: "⚡",
    triggers: [
      { id: "scarcity", label: "Scarcity", description: "Limited quantity or availability" },
      { id: "fomo", label: "FOMO", description: "Others are already benefiting" },
      { id: "urgency", label: "Urgency", description: "Time-limited opportunity" },
      { id: "loss-aversion", label: "Loss Aversion", description: "Frame inaction as losing something" },
      { id: "deadline-pressure", label: "Deadline Pressure", description: "External deadline creates natural urgency" },
    ],
    bestPhases: ["most_aware"],
    insight: "Only works when the audience already wants it. Top-funnel urgency is wasted budget.",
  },
  {
    id: "value_practicality",
    label: "Value & Practicality",
    subtitle: "Rational-emotional mix",
    icon: "≡",
    triggers: [
      { id: "value", label: "Value", description: "Show the ROI or cost-benefit" },
      { id: "simplicity", label: "Simplicity", description: "Position as the easiest path" },
      { id: "speed", label: "Speed", description: "Emphasise time saved" },
      { id: "convenience", label: "Convenience", description: "Remove friction from the process" },
      { id: "control", label: "Control", description: "Give them agency over the outcome" },
      { id: "savings", label: "Savings", description: "Show money saved or value gained" },
    ],
    bestPhases: ["solution_aware", "product_aware"],
    insight: "The rational buyer needs this. Sell logic alongside emotion.",
  },
];

// ── Simplified Intents (Pro Tier) ───────────────────────────────────────

export type SimpleIntent = "educate" | "persuade" | "build_trust" | "create_urgency" | "inspire";

export interface SimpleIntentConfig {
  id: SimpleIntent;
  label: string;
  description: string;
  mapsToCategories: string[];
  mapsToPhases: AwarenessPhase[];
}

export const SIMPLE_INTENTS: SimpleIntentConfig[] = [
  {
    id: "educate",
    label: "Educate",
    description: "Lead with insight. The reader should learn something.",
    mapsToCategories: ["cognitive", "value_practicality"],
    mapsToPhases: ["problem_unaware", "problem_aware"],
  },
  {
    id: "persuade",
    label: "Persuade",
    description: "Make a case. Show why this matters and why now.",
    mapsToCategories: ["positive_pull", "identity_status"],
    mapsToPhases: ["solution_aware", "product_aware"],
  },
  {
    id: "build_trust",
    label: "Build Trust",
    description: "Reduce doubt. Lead with proof and transparency.",
    mapsToCategories: ["trust_safety", "value_practicality"],
    mapsToPhases: ["product_aware", "most_aware"],
  },
  {
    id: "create_urgency",
    label: "Create Urgency",
    description: "Drive action. Time or availability pressure.",
    mapsToCategories: ["urgency_loss", "negative_push"],
    mapsToPhases: ["most_aware"],
  },
  {
    id: "inspire",
    label: "Inspire",
    description: "Connect to identity and aspiration. Make them feel something.",
    mapsToCategories: ["positive_pull", "identity_status"],
    mapsToPhases: ["problem_aware", "solution_aware"],
  },
];

// ── Helpers ─────────────────────────────────────────────────────────────

export function getTriggerById(triggerId: string): EmotionalTrigger | undefined {
  for (const cat of TRIGGER_CATEGORIES) {
    const found = cat.triggers.find((t) => t.id === triggerId);
    if (found) return found;
  }
  return undefined;
}

export function getCategoryForTrigger(triggerId: string): TriggerCategory | undefined {
  return TRIGGER_CATEGORIES.find((cat) => cat.triggers.some((t) => t.id === triggerId));
}

export function isPhaseMismatch(triggerId: string, phase: AwarenessPhase): boolean {
  const category = getCategoryForTrigger(triggerId);
  if (!category) return false;
  return !category.bestPhases.includes(phase);
}

export function getRecommendedTriggers(phase: AwarenessPhase): EmotionalTrigger[] {
  return TRIGGER_CATEGORIES
    .filter((cat) => cat.bestPhases.includes(phase))
    .flatMap((cat) => cat.triggers);
}
