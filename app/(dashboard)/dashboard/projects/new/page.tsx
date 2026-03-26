"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { createProject } from "@/lib/db";
import { v4 as uuid } from "uuid";
import {
  Project,
  Pillar,
  PlatformConfig,
  Voice,
  getDefaultVoice,
  PLATFORMS,
  PLAN_LIMITS,
  SentencePattern,
} from "@/lib/types";

const STEPS = ["Basics", "Voice", "Pillars", "Platforms"] as const;

export default function NewProjectPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Step 1: Basics
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [color, setColor] = useState("#6366f1");

  // Step 2: Voice (Path B questionnaire)
  const [voice, setVoice] = useState<Voice>(getDefaultVoice());
  const [preferredInput, setPreferredInput] = useState("");
  const [bannedInput, setBannedInput] = useState("");
  const [constraintInput, setConstraintInput] = useState("");
  const [patterns, setPatterns] = useState<SentencePattern[]>([]);
  const [newPattern, setNewPattern] = useState<SentencePattern>({ description: "", badExample: "", goodExample: "" });

  // Step 3: Pillars
  const [pillars, setPillars] = useState<Pillar[]>([{ id: uuid(), label: "", hint: "" }]);

  // Step 4: Platforms
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformConfig[]>([]);

  const updateVoice = (partial: Partial<Voice>) => setVoice((v) => ({ ...v, ...partial }));

  const addPattern = () => {
    if (newPattern.description && newPattern.badExample && newPattern.goodExample) {
      setPatterns([...patterns, newPattern]);
      setNewPattern({ description: "", badExample: "", goodExample: "" });
    }
  };

  const togglePlatform = (platformId: string) => {
    setSelectedPlatforms((prev) => {
      const exists = prev.find((p) => p.platformId === platformId);
      if (exists) return prev.filter((p) => p.platformId !== platformId);
      return [...prev, { platformId, isPrimary: prev.length === 0, voiceNotes: "" }];
    });
  };

  const updatePlatformNotes = (platformId: string, voiceNotes: string) => {
    setSelectedPlatforms((prev) =>
      prev.map((p) => (p.platformId === platformId ? { ...p, voiceNotes } : p))
    );
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setSaveError("");

    const filteredPillars = pillars.filter((p) => p.label.trim());

    const project: Project = {
      id: uuid(),
      userId: user.id,
      name,
      description,
      websiteUrl,
      color,
      createdAt: new Date().toISOString(),
      voice: {
        ...voice,
        vocabularyPreferred: preferredInput.split(",").map((s) => s.trim()).filter(Boolean),
        vocabularyBanned: bannedInput.split(",").map((s) => s.trim()).filter(Boolean),
        uniqueConstraints: constraintInput.split("\n").map((s) => s.trim()).filter(Boolean),
        sentencePatternsBanned: patterns,
      },
      pillars: filteredPillars,
      platforms: selectedPlatforms,
    };

    const createError = await createProject(project);
    if (createError) {
      setSaveError(createError);
      setSaving(false);
      return;
    }
    router.push(`/dashboard/projects/${project.id}`);
  };

  const planLimit = user ? PLAN_LIMITS[user.plan] : PLAN_LIMITS.free;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Create Project</h1>

      {/* Step indicator */}
      <div className="mt-6 flex gap-2">
        {STEPS.map((s, i) => (
          <button
            key={s}
            onClick={() => i < step && setStep(i)}
            className={`flex-1 rounded-lg py-2 text-center text-sm font-medium transition ${
              i === step
                ? "bg-indigo-600 text-white"
                : i < step
                ? "bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 cursor-pointer"
                : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="mt-8 rounded-xl bg-[#F8F8FF] dark:bg-gray-900 p-6 shadow-sm ring-1 ring-gray-200 dark:ring-gray-700">
        {/* STEP 1: Basics */}
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Project name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. My SaaS Brand"
                className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Short description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="One line about this brand"
                className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Website URL (optional)</label>
              <input
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Brand colour</label>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="mt-1 h-10 w-20 cursor-pointer rounded border border-gray-300 dark:border-gray-600"
              />
            </div>
          </div>
        )}

        {/* STEP 2: Voice Questionnaire (Path B) */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Describe your brand&apos;s personality in one sentence
              </label>
              <textarea
                value={voice.toneDescription}
                onChange={(e) => updateVoice({ toneDescription: e.target.value })}
                rows={2}
                className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                If your brand were a person speaking, who would they sound like?
              </label>
              <input
                value={voice.authorityModel}
                onChange={(e) => updateVoice({ authorityModel: e.target.value })}
                placeholder='e.g. "stern professor", "knowledgeable friend", "sharp journalist"'
                className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Contractions?</label>
                <select
                  value={voice.contractions ? "yes" : "no"}
                  onChange={(e) => updateVoice({ contractions: e.target.value === "yes" })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Emojis?</label>
                <select
                  value={voice.emojiUse}
                  onChange={(e) => updateVoice({ emojiUse: e.target.value as Voice["emojiUse"] })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="never">Never</option>
                  <option value="sparingly">Sparingly</option>
                  <option value="frequently">Frequently</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Hashtags?</label>
                <select
                  value={voice.hashtagStyle}
                  onChange={(e) => updateVoice({ hashtagStyle: e.target.value as Voice["hashtagStyle"] })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="none">None</option>
                  <option value="minimal">3-5 per post</option>
                  <option value="heavy">10+</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Technical level?</label>
                <select
                  value={voice.sentenceStyle.technicalDensity}
                  onChange={(e) =>
                    updateVoice({
                      sentenceStyle: { ...voice.sentenceStyle, technicalDensity: e.target.value as "low" | "medium" | "high" },
                    })
                  }
                  className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="low">Plain language</option>
                  <option value="medium">Some jargon</option>
                  <option value="high">Heavy technical</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Formality</label>
                <select
                  value={voice.formality}
                  onChange={(e) => updateVoice({ formality: e.target.value as Voice["formality"] })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="casual">Casual</option>
                  <option value="conversational">Conversational</option>
                  <option value="professional">Professional</option>
                  <option value="academic">Academic</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Person</label>
                <select
                  value={voice.person}
                  onChange={(e) => updateVoice({ person: e.target.value as Voice["person"] })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="first">First person</option>
                  <option value="second">Second person</option>
                  <option value="third">Third person</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Words/phrases your brand uses often (comma-separated)
              </label>
              <textarea
                value={preferredInput}
                onChange={(e) => setPreferredInput(e.target.value)}
                rows={2}
                placeholder="e.g. actionable, compound growth, first principles"
                className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Words/phrases your brand should NEVER use (comma-separated)
              </label>
              <textarea
                value={bannedInput}
                onChange={(e) => setBannedInput(e.target.value)}
                rows={2}
                placeholder='e.g. synergy, circle back, deep dive, "game changer"'
                className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Sentence patterns you hate (describe or give examples)
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                e.g. &quot;Not X, but Y&quot; constructions, rhetorical questions, starting with &quot;So,&quot;
              </p>
              {patterns.map((p, i) => (
                <div key={i} className="mt-2 rounded border border-gray-200 dark:border-gray-700 bg-[#F0F0F8] dark:bg-gray-800 p-3 text-sm">
                  <p className="font-medium">{p.description}</p>
                  <p className="text-red-600">BAD: {p.badExample}</p>
                  <p className="text-green-600">GOOD: {p.goodExample}</p>
                  <button
                    onClick={() => setPatterns(patterns.filter((_, j) => j !== i))}
                    className="mt-1 text-xs text-red-500 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="mt-2 space-y-2 rounded border border-gray-200 dark:border-gray-700 p-3">
                <input
                  value={newPattern.description}
                  onChange={(e) => setNewPattern({ ...newPattern, description: e.target.value })}
                  placeholder="Pattern description"
                  className="block w-full rounded border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-2 py-1.5 text-sm"
                />
                <input
                  value={newPattern.badExample}
                  onChange={(e) => setNewPattern({ ...newPattern, badExample: e.target.value })}
                  placeholder="BAD example"
                  className="block w-full rounded border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-2 py-1.5 text-sm"
                />
                <input
                  value={newPattern.goodExample}
                  onChange={(e) => setNewPattern({ ...newPattern, goodExample: e.target.value })}
                  placeholder="GOOD example"
                  className="block w-full rounded border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-2 py-1.5 text-sm"
                />
                <button onClick={addPattern} className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500">
                  + Add pattern
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">CTA style</label>
              <input
                value={voice.ctaStyle}
                onChange={(e) => updateVoice({ ctaStyle: e.target.value })}
                placeholder="How do your posts typically end?"
                className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Proof format</label>
              <input
                value={voice.proofFormat}
                onChange={(e) => updateVoice({ proofFormat: e.target.value })}
                placeholder="How do you demonstrate credibility? Data, testimonials, credentials?"
                className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Any other unique constraints? (one per line)
              </label>
              <textarea
                value={constraintInput}
                onChange={(e) => setConstraintInput(e.target.value)}
                rows={3}
                placeholder="e.g. Always refer to the product as 'the platform', never 'the app'"
                className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}

        {/* STEP 3: Pillars */}
        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              What are the 3-7 main topics or angles you post about?
              {planLimit.pillars < 999 && (
                <span className="ml-1 text-amber-600 dark:text-amber-400">({planLimit.pillars} on {user?.plan} plan)</span>
              )}
            </p>
            {pillars.map((pillar, i) => (
              <div key={pillar.id} className="flex gap-2">
                <div className="flex-1 space-y-2">
                  <input
                    value={pillar.label}
                    onChange={(e) => {
                      const updated = [...pillars];
                      updated[i] = { ...pillar, label: e.target.value };
                      setPillars(updated);
                    }}
                    placeholder="Pillar name (e.g. Myth-Bust)"
                    className="block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <input
                    value={pillar.hint}
                    onChange={(e) => {
                      const updated = [...pillars];
                      updated[i] = { ...pillar, hint: e.target.value };
                      setPillars(updated);
                    }}
                    placeholder="Short description / hint"
                    className="block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                {pillars.length > 1 && (
                  <button
                    onClick={() => setPillars(pillars.filter((_, j) => j !== i))}
                    className="self-start rounded p-2 text-gray-400 dark:text-gray-500 hover:text-red-500"
                  >
                    &times;
                  </button>
                )}
              </div>
            ))}
            {pillars.length < 7 && (
              <button
                onClick={() => setPillars([...pillars, { id: uuid(), label: "", hint: "" }])}
                className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500"
              >
                + Add pillar
              </button>
            )}
          </div>
        )}

        {/* STEP 4: Platforms */}
        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Which platforms do you post on?
              {planLimit.platforms < 999 && (
                <span className="ml-1 text-amber-600 dark:text-amber-400">({planLimit.platforms} on {user?.plan} plan)</span>
              )}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {PLATFORMS.map((platform) => {
                const selected = selectedPlatforms.some((p) => p.platformId === platform.id);
                const atLimit = false;
                return (
                  <button
                    key={platform.id}
                    onClick={() => !atLimit && togglePlatform(platform.id)}
                    disabled={atLimit}
                    className={`rounded-lg border p-3 text-left text-sm font-medium transition ${
                      selected
                        ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300"
                        : atLimit
                        ? "border-gray-200 dark:border-gray-700 bg-[#F0F0F8] dark:bg-gray-800 text-gray-400 dark:text-gray-500 cursor-not-allowed"
                        : "border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-indigo-300"
                    }`}
                  >
                    {platform.label}
                    <span className="block text-xs font-normal text-gray-500 dark:text-gray-400">{platform.maxChars} char limit</span>
                  </button>
                );
              })}
            </div>

            {selectedPlatforms.length > 0 && (
              <div className="space-y-3 pt-4">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Platform-specific voice notes (optional)</p>
                {selectedPlatforms.map((p) => (
                  <div key={p.platformId}>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 capitalize">{p.platformId}</label>
                    <input
                      value={p.voiceNotes}
                      onChange={(e) => updatePlatformNotes(p.platformId, e.target.value)}
                      placeholder={`e.g. "${p.platformId} is my authority channel — longer, more technical"`}
                      className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-[#F8F8FF] dark:bg-gray-800 text-slate-800 dark:text-gray-100 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {saveError && <p className="mt-4 text-sm text-red-600">{saveError}</p>}

        {/* Navigation */}
        <div className="mt-8 flex justify-between">
          {step > 0 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="rounded-lg border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-[#F0F0F8] dark:hover:bg-gray-800"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {step < STEPS.length - 1 ? (
            <button
              onClick={() => setStep(step + 1)}
              disabled={step === 0 && !name.trim()}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleSave}
              disabled={saving || selectedPlatforms.length === 0}
              className="rounded-lg bg-indigo-600 px-6 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Project"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
