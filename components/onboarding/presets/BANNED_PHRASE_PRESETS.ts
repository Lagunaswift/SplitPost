export interface BannedPhrasePreset {
  label: string;
  category: "filler" | "formatting";
}

export const BANNED_PHRASE_PRESETS: BannedPhrasePreset[] = [
  { label: "let's dive in", category: "filler" },
  { label: "at the end of the day", category: "filler" },
  { label: "here's the thing", category: "filler" },
  { label: "game changer", category: "filler" },
  { label: "the key takeaway", category: "filler" },
  { label: "it's worth noting", category: "filler" },
  { label: "simply put", category: "filler" },
  { label: "in other words", category: "filler" },
  { label: "the bottom line", category: "filler" },
  { label: "let me explain", category: "filler" },
  { label: "when it comes to", category: "filler" },
  { label: "level up", category: "filler" },
  { label: "deep dive", category: "filler" },
  { label: "unpack this", category: "filler" },
  { label: "here's the kicker", category: "filler" },
  { label: "here's where it gets interesting", category: "filler" },
  { label: "imagine a world where", category: "filler" },
  { label: "in conclusion", category: "filler" },
  { label: "to sum up", category: "filler" },
  { label: "despite these challenges", category: "filler" },
  { label: "the answer is simple", category: "filler" },
  // Formatting bans
  { label: "Em dashes", category: "formatting" },
  { label: "Ellipsis", category: "formatting" },
  { label: "ALL CAPS", category: "formatting" },
  { label: "Rhetorical questions", category: "formatting" },
  { label: "Unicode arrows (\u2192)", category: "formatting" },
];
