"use client";

import { useEffect, useState, use } from "react";
import { useAuth } from "@/lib/auth-context";
import { getProject, updateProject } from "@/lib/db";
import { Project, Voice, SentencePattern } from "@/lib/types";
import Link from "next/link";

export default function VoiceEditorPage(props: { params: Promise<{ id: string }> }) {
  const { id } = use(props.params);
  const { user } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [voice, setVoice] = useState<Voice | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Tag inputs
  const [preferredInput, setPreferredInput] = useState("");
  const [bannedInput, setBannedInput] = useState("");
  const [constraintInput, setConstraintInput] = useState("");
  const [newPattern, setNewPattern] = useState<SentencePattern>({ description: "", badExample: "", goodExample: "" });

  useEffect(() => {
    if (!user) return;
    getProject(id).then((p) => {
      if (p) {
        setProject(p);
        setVoice(p.voice);
        setPreferredInput(p.voice.vocabularyPreferred.join(", "));
        setBannedInput(p.voice.vocabularyBanned.join(", "));
        setConstraintInput(p.voice.uniqueConstraints.join("\n"));
      }
    });
  }, [user, id]);

  const updateVoice = (partial: Partial<Voice>) => {
    if (voice) setVoice({ ...voice, ...partial });
  };

  const addPattern = () => {
    if (!voice || !newPattern.description) return;
    updateVoice({ sentencePatternsBanned: [...voice.sentencePatternsBanned, newPattern] });
    setNewPattern({ description: "", badExample: "", goodExample: "" });
  };

  const removePattern = (i: number) => {
    if (!voice) return;
    updateVoice({ sentencePatternsBanned: voice.sentencePatternsBanned.filter((_, j) => j !== i) });
  };

  const handleSave = async () => {
    if (!project || !voice) return;
    setSaving(true);
    await updateProject(project.id, {
      voice: {
        ...voice,
        vocabularyPreferred: preferredInput.split(",").map((s) => s.trim()).filter(Boolean),
        vocabularyBanned: bannedInput.split(",").map((s) => s.trim()).filter(Boolean),
        uniqueConstraints: constraintInput.split("\n").map((s) => s.trim()).filter(Boolean),
      },
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (!voice || !project) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Voice Profile — {project.name}</h1>
        <Link
          href={`/dashboard/projects/${project.id}`}
          className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300"
        >
          Back to project
        </Link>
      </div>

      <div className="mt-6 space-y-6 rounded-xl bg-[#F8F8FF] dark:bg-gray-900 p-6 shadow-sm ring-1 ring-gray-200 dark:ring-gray-700">
        <Section title="Tone & Style">
          <Field label="Tone description">
            <textarea value={voice.toneDescription} onChange={(e) => updateVoice({ toneDescription: e.target.value })} rows={2} className="input" />
          </Field>
          <Field label="Authority model">
            <input value={voice.authorityModel} onChange={(e) => updateVoice({ authorityModel: e.target.value })} className="input" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Formality">
              <select value={voice.formality} onChange={(e) => updateVoice({ formality: e.target.value as Voice["formality"] })} className="input">
                <option value="casual">Casual</option>
                <option value="conversational">Conversational</option>
                <option value="professional">Professional</option>
                <option value="academic">Academic</option>
              </select>
            </Field>
            <Field label="Person">
              <select value={voice.person} onChange={(e) => updateVoice({ person: e.target.value as Voice["person"] })} className="input">
                <option value="first">First</option>
                <option value="second">Second</option>
                <option value="third">Third</option>
                <option value="mixed">Mixed</option>
              </select>
            </Field>
          </div>
        </Section>

        <Section title="Language Rules">
          <div className="grid grid-cols-3 gap-4">
            <Field label="Contractions">
              <select value={voice.contractions ? "yes" : "no"} onChange={(e) => updateVoice({ contractions: e.target.value === "yes" })} className="input">
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </Field>
            <Field label="Emojis">
              <select value={voice.emojiUse} onChange={(e) => updateVoice({ emojiUse: e.target.value as Voice["emojiUse"] })} className="input">
                <option value="never">Never</option>
                <option value="sparingly">Sparingly</option>
                <option value="frequently">Frequently</option>
              </select>
            </Field>
            <Field label="Hashtags">
              <select value={voice.hashtagStyle} onChange={(e) => updateVoice({ hashtagStyle: e.target.value as Voice["hashtagStyle"] })} className="input">
                <option value="none">None</option>
                <option value="minimal">Minimal</option>
                <option value="heavy">Heavy</option>
              </select>
            </Field>
          </div>
        </Section>

        <Section title="Vocabulary">
          <Field label="Preferred words (comma-separated)">
            <textarea value={preferredInput} onChange={(e) => setPreferredInput(e.target.value)} rows={2} className="input" />
          </Field>
          <Field label="Banned words (comma-separated)">
            <textarea value={bannedInput} onChange={(e) => setBannedInput(e.target.value)} rows={2} className="input" />
          </Field>
        </Section>

        <Section title="Sentence Patterns Banned">
          {voice.sentencePatternsBanned.map((p, i) => (
            <div key={i} className="rounded border border-gray-200 dark:border-gray-700 bg-[#F0F0F8] dark:bg-gray-800 p-3 text-sm">
              <p className="font-medium">{p.description}</p>
              <p className="text-red-600">BAD: {p.badExample}</p>
              <p className="text-green-600">GOOD: {p.goodExample}</p>
              <button onClick={() => removePattern(i)} className="mt-1 text-xs text-red-500">Remove</button>
            </div>
          ))}
          <div className="space-y-2 rounded border border-gray-200 dark:border-gray-700 p-3">
            <input value={newPattern.description} onChange={(e) => setNewPattern({ ...newPattern, description: e.target.value })} placeholder="Pattern description" className="input" />
            <input value={newPattern.badExample} onChange={(e) => setNewPattern({ ...newPattern, badExample: e.target.value })} placeholder="BAD example" className="input" />
            <input value={newPattern.goodExample} onChange={(e) => setNewPattern({ ...newPattern, goodExample: e.target.value })} placeholder="GOOD example" className="input" />
            <button onClick={addPattern} className="text-sm font-medium text-indigo-600 dark:text-indigo-400">+ Add pattern</button>
          </div>
        </Section>

        <Section title="Proof & CTAs">
          <Field label="Proof format">
            <input value={voice.proofFormat} onChange={(e) => updateVoice({ proofFormat: e.target.value })} className="input" />
          </Field>
          <Field label="CTA style">
            <input value={voice.ctaStyle} onChange={(e) => updateVoice({ ctaStyle: e.target.value })} className="input" />
          </Field>
        </Section>

        <Section title="Unique Constraints">
          <Field label="One per line">
            <textarea value={constraintInput} onChange={(e) => setConstraintInput(e.target.value)} rows={4} className="input" />
          </Field>
        </Section>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {saving ? "Saving..." : saved ? "Saved" : "Save Voice Profile"}
        </button>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-slate-800 dark:text-white uppercase tracking-wider">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
      {children}
    </div>
  );
}
