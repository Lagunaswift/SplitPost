// ─── Enhanced Pillar Interface ───
// Replaces the existing Pillar interface in lib/types.ts

export interface Pillar {
  id: string;
  label: string;
  hint: string;
  structure: string;  // NEW: structural template for prompt injection
}

// ─── Preset Pillar Templates ───
// Used in onboarding quiz and pillar creation UI
// Each preset includes a structural template that tells the AI HOW to shape the post

export const PILLAR_PRESETS: Omit<Pillar, "id">[] = [
  {
    label: "Myth-bust",
    hint: "Challenge a common misconception in your industry",
    structure: `Open with the widely-held belief stated as if it were fact — do not frame it as a question.
Second beat: introduce the counter-evidence, reframe, or lived experience that contradicts it.
Close with the corrected understanding stated plainly.
Tone should be confident, not smug. You are correcting, not dunking.`
  },
  {
    label: "Case study",
    hint: "Walk through a real example or client story",
    structure: `Open with the situation or problem in one line — make it specific, not abstract.
Middle: what was tried, what actually happened, include at least one concrete detail (number, timeframe, tool, or quote).
Close with the takeaway or result. End on the lesson, not the brag.
Structure is chronological: before → during → after.`
  },
  {
    label: "Behind the scenes",
    hint: "Show your process, tools, or day-to-day reality",
    structure: `Open with what the audience normally sees (the polished output).
Then pull back the curtain: show the messy reality, the actual process, the tools, the time it took.
Close with what this reveals about the work that most people overlook.
Tone is candid and slightly informal — this is the "real" version.`
  },
  {
    label: "Hot take",
    hint: "Share a strong or contrarian opinion",
    structure: `Open with the opinion stated boldly in one sentence. No hedging, no preamble.
Follow with 2-3 supporting points — why you hold this position.
Acknowledge the obvious counterargument in one line, then dismiss or reframe it.
Close by restating the take or its implication.
This should feel like a confident assertion, not a rant.`
  },
  {
    label: "How-to",
    hint: "Teach a specific skill or process step by step",
    structure: `Open with what the reader will be able to do after reading this.
Break the process into clear sequential steps — each step is one action, not a paragraph.
Include at least one "watch out for" or common mistake per the process.
Close with what the result should look like when done correctly.
Tone is instructional and direct — a manual, not a lecture.`
  },
  {
    label: "Lesson learned",
    hint: "Share a mistake and what you took from it",
    structure: `Open with the mistake or failure — state it plainly without excessive self-deprecation.
Middle: what you assumed, what actually happened, what went wrong.
Close with the specific lesson and how it changed your approach going forward.
This should feel honest, not performatively humble. The lesson must be actionable, not just "I learned to try harder."`
  },
  {
    label: "Industry news",
    hint: "React to or break down recent developments",
    structure: `Open with the news or development in one factual line.
Then give your take: what this means for your audience specifically.
Include at least one concrete implication or action item.
Close with a forward-looking statement — what to watch for next, or what to do now.
Tone is informed and opinionated, not just reporting.`
  },
  {
    label: "Personal story",
    hint: "A moment from your experience that connects to a broader point",
    structure: `Open in the middle of the moment — drop the reader into the scene, not the backstory.
Build with specific sensory or emotional detail — make it feel lived, not summarised.
Pivot to the broader point or lesson in the second half.
Close on the takeaway, not the story. The story serves the point, not the other way around.`
  },
  {
    label: "Curated resource",
    hint: "Share a tool, book, or article with your take on it",
    structure: `Open with what the resource is and why it matters — one sentence.
Give your personal take: what specifically was useful, surprising, or worth paying attention to.
Include one concrete example or quote that illustrates why it is worth the reader's time.
Close with who this is for and who should skip it.
This is a recommendation with opinion, not a book report.`
  },
  {
    label: "Data breakdown",
    hint: "Analyse numbers, trends, or research findings",
    structure: `Open with the most surprising or counterintuitive number or finding.
Provide context: where the data comes from, what the baseline is, why it matters.
Draw out 1-2 implications that are not obvious from the number alone.
Close with what the audience should do differently based on this data.
Tone is analytical but accessible — explain the significance, not just the statistic.`
  },
  {
    label: "Audience Q&A",
    hint: "Answer a question your audience frequently asks",
    structure: `Open with the question stated plainly — as the audience would actually phrase it.
Answer directly in the first line after the question. No buildup.
Then expand: add nuance, caveats, or the "it depends" factors.
Close with the one-line version someone could screenshot and remember.
This should feel like a straight answer from someone who has been asked this a hundred times.`
  }
];
