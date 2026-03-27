export interface AuthorityModel {
  key: string;
  label: string;
  description: string;
  exampleText: string;
}

export const AUTHORITY_MODELS: AuthorityModel[] = [
  {
    key: "friend",
    label: "Knowledgeable friend",
    description: "Warm but informed. Explains clearly.",
    exampleText:
      "You already know that most AI content sounds generic. The reason is simple: these tools match your tone loosely, but they don\u2019t enforce specific rules. So you end up fixing every post manually.",
  },
  {
    key: "professor",
    label: "Stern professor",
    description: "Authoritative and precise. No filler.",
    exampleText:
      "AI-generated content defaults to generic output. The cause is structural: tools approximate tone without enforcing constraints. Manual correction on every output is the predictable result.",
  },
  {
    key: "journalist",
    label: "Sharp journalist",
    description: "Punchy and economical. Leads with the point.",
    exampleText:
      "AI content sounds the same everywhere. Not because the models are bad. Because the tools don\u2019t enforce rules. They guess at tone. You fix what they get wrong.",
  },
  {
    key: "mentor",
    label: "Warm mentor",
    description: "Encouraging and patient.",
    exampleText:
      "If you\u2019ve spent twenty minutes editing AI output that was supposed to save you time, you\u2019re not alone. Most tools only loosely match your tone without checking against your rules.",
  },
  {
    key: "comedian",
    label: "Dry comedian",
    description: "Deadpan. Makes the point through understatement.",
    exampleText:
      "AI content tools promise to sound like you. They do not. What they actually do is produce something that sounds like everyone, then leave you to fix it. Remarkably, no one tried enforcing rules instead.",
  },
];
