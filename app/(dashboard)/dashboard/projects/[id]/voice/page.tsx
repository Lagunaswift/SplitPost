"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { getProject, updateProject } from "@/lib/db";
import { Project, Voice, Pillar, SentencePattern } from "@/lib/types";
import { v4 as uuid } from "uuid";
import { ToggleChip } from "@/components/ui/ToggleChip";
import { SingleSelectRow } from "@/components/ui/SingleSelectRow";
import { AuthorityModelSelector } from "@/components/ui/AuthorityModelSelector";
import { BANNED_PHRASE_PRESETS } from "@/components/onboarding/presets/BANNED_PHRASE_PRESETS";
import { VOCAB_PRESETS } from "@/components/onboarding/presets/VOCAB_PRESETS";
import { PATTERN_PRESETS } from "@/components/onboarding/presets/PATTERN_PRESETS";
import { PILLAR_PRESETS } from "@/components/onboarding/presets/PILLAR_PRESETS";
import { AUTHORITY_MODELS } from "@/components/onboarding/presets/AUTHORITY_MODELS";

export default function VoiceEditorPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [voice, setVoice] = useState<Voice | null>(null);
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  // Custom inputs
  const [customBan, setCustomBan] = useState("");
  const [customVocab, setCustomVocab] = useState("");
  const [customAuthorityModel, setCustomAuthorityModel] = useState("");
  const [newPattern, setNewPattern] = useState<SentencePattern>({ description: "", badExample: "", goodExample: "" });
  const [newPillarName, setNewPillarName] = useState("");

  useEffect(() => {
    if (!user || !id) return;
    getProject(id).then((p) => {
      if (p) {
        setProject(p);
        setVoice(p.voice);
        setPillars(p.pillars);
        const matchedModel = AUTHORITY_MODELS.find((m) => m.label === p.voice.authorityModel);
        if (!matchedModel && p.voice.authorityModel) {
          setCustomAuthorityModel(p.voice.authorityModel);
        }
      }
      setLoading(false);
    });
  }, [user, id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--rose)]" />
      </div>
    );
  }

  if (!project || !voice) {
    return <div className="text-center py-20 text-[var(--navy-faint)]">Project not found.</div>;
  }

  const updateVoice = (partial: Partial<Voice>) => setVoice((v) => (v ? { ...v, ...partial } : v));

  const handleSave = async () => {
    if (!voice || !project) return;
    setSaving(true);
    setSaved(false);
    const finalVoice = { ...voice };
    if (customAuthorityModel) {
      finalVoice.authorityModel = customAuthorityModel;
    }
    await updateProject(project.id, { voice: finalVoice, pillars });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const selectedModelKey = AUTHORITY_MODELS.find((m) => m.label === voice.authorityModel)?.key || "";

  const toggleBannedPhrase = (label: string) => {
    const banned = voice.vocabularyBanned;
    if (banned.includes(label)) {
      updateVoice({ vocabularyBanned: banned.filter((b) => b !== label) });
    } else {
      updateVoice({ vocabularyBanned: [...banned, label] });
    }
  };

  const togglePreferredVocab = (word: string) => {
    const preferred = voice.vocabularyPreferred;
    if (preferred.includes(word)) {
      updateVoice({ vocabularyPreferred: preferred.filter((w) => w !== word) });
    } else {
      updateVoice({ vocabularyPreferred: [...preferred, word] });
    }
  };

  const togglePattern = (preset: typeof PATTERN_PRESETS[number]) => {
    const patterns = voice.sentencePatternsBanned;
    const exists = patterns.find((p) => p.description === preset.description);
    if (exists) {
      updateVoice({ sentencePatternsBanned: patterns.filter((p) => p.description !== preset.description) });
    } else {
      updateVoice({
        sentencePatternsBanned: [
          ...patterns,
          { description: preset.description, badExample: preset.badExample, goodExample: preset.goodExample },
        ],
      });
    }
  };

  const addCustomPattern = () => {
    if (!newPattern.description) return;
    updateVoice({
      sentencePatternsBanned: [...voice.sentencePatternsBanned, newPattern],
    });
    setNewPattern({ description: "", badExample: "", goodExample: "" });
  };

  const addPillarPreset = (preset: typeof PILLAR_PRESETS[number]) => {
    if (pillars.find((p) => p.label === preset.label)) return;
    setPillars([...pillars, { id: uuid(), ...preset }]);
  };

  return (
    <div className="mx-auto max-w-2xl pb-20">
      <div className="flex items-center justify-between mb-8">
        <div>
          <button onClick={() => router.back()} className="text-sm text-[var(--navy-faint)] hover:text-[var(--navy)] mb-2">
            &larr; Back to project
          </button>
          <h1 className="font-[family-name:var(--font-display)] text-2xl">Voice Profile</h1>
          <p className="text-sm text-[var(--navy-faint)] mt-1">{project.name}</p>
        </div>
      </div>

      {/* Authority Model */}
      <Section label="Voice identity">
        <AuthorityModelSelector
          selected={selectedModelKey}
          onChange={(key) => {
            const model = AUTHORITY_MODELS.find((m) => m.key === key);
            if (model) {
              updateVoice({ authorityModel: model.label });
              setCustomAuthorityModel("");
            }
          }}
          customValue={customAuthorityModel}
          onCustomChange={(v) => {
            setCustomAuthorityModel(v);
            updateVoice({ authorityModel: v });
          }}
        />
        <div className="mt-6">
          <label className="text-sm font-medium mb-1.5 block">Tone description</label>
          <textarea
            value={voice.toneDescription}
            onChange={(e) => updateVoice({ toneDescription: e.target.value })}
            rows={2}
            placeholder="Describe your brand's personality in one sentence"
            className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y"
          />
        </div>
        <div className="mt-4">
          <label className="text-sm font-medium mb-1.5 block">Formality</label>
          <SingleSelectRow
            options={["Casual", "Conversational", "Professional", "Academic"]}
            selected={voice.formality.charAt(0).toUpperCase() + voice.formality.slice(1)}
            onChange={(v) => updateVoice({ formality: v.toLowerCase() as Voice["formality"] })}
          />
        </div>
        <div className="mt-4">
          <label className="text-sm font-medium mb-1.5 block">Person</label>
          <SingleSelectRow
            options={["First (I/we)", "Second (you/your)", "Third", "Mixed"]}
            selected={
              voice.person === "first" ? "First (I/we)" :
              voice.person === "second" ? "Second (you/your)" :
              voice.person === "third" ? "Third" : "Mixed"
            }
            onChange={(v) => {
              const map: Record<string, Voice["person"]> = { "First (I/we)": "first", "Second (you/your)": "second", "Third": "third", "Mixed": "mixed" };
              updateVoice({ person: map[v] });
            }}
          />
        </div>
      </Section>

      {/* Language Rules */}
      <Section label="Language rules">
        <div className="space-y-5">
          <div>
            <label className="text-sm font-medium mb-1.5 block">Contractions</label>
            <SingleSelectRow
              options={["Allow", "No contractions"]}
              selected={voice.contractions ? "Allow" : "No contractions"}
              onChange={(v) => updateVoice({ contractions: v === "Allow" })}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Emoji</label>
            <SingleSelectRow
              options={["Never", "Sparingly", "Frequently"]}
              selected={voice.emojiUse.charAt(0).toUpperCase() + voice.emojiUse.slice(1)}
              onChange={(v) => updateVoice({ emojiUse: v.toLowerCase() as Voice["emojiUse"] })}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Exclamation marks</label>
            <SingleSelectRow
              options={["Never", "Rare", "Frequent"]}
              selected={voice.exclamationMarks.charAt(0).toUpperCase() + voice.exclamationMarks.slice(1)}
              onChange={(v) => updateVoice({ exclamationMarks: v.toLowerCase() as Voice["exclamationMarks"] })}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Hashtags</label>
            <SingleSelectRow
              options={["None", "3-5", "10+"]}
              selected={voice.hashtagStyle === "none" ? "None" : voice.hashtagStyle === "minimal" ? "3-5" : "10+"}
              onChange={(v) => {
                const map: Record<string, Voice["hashtagStyle"]> = { "None": "none", "3-5": "minimal", "10+": "heavy" };
                updateVoice({ hashtagStyle: map[v] });
              }}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1.5 block">Bold emphasis</label>
            <SingleSelectRow
              options={["No bold", "Sparingly", "Key phrases"]}
              selected={voice.boldEmphasis ? "Sparingly" : "No bold"}
              onChange={(v) => updateVoice({ boldEmphasis: v !== "No bold" })}
            />
          </div>
        </div>
      </Section>

      {/* Banned Phrases */}
      <Section label="Banned phrases">
        <p className="text-[13px] text-[var(--navy-faint)] mb-4">Click to toggle. Add custom bans below.</p>
        <div className="mb-4">
          <p className="text-sm font-medium mb-2">AI filler phrases</p>
          <div className="flex flex-wrap gap-2">
            {BANNED_PHRASE_PRESETS.filter((p) => p.category === "filler").map((preset) => (
              <ToggleChip
                key={preset.label}
                label={preset.label}
                active={voice.vocabularyBanned.includes(preset.label)}
                variant="ban"
                onClick={() => toggleBannedPhrase(preset.label)}
              />
            ))}
          </div>
        </div>
        <div className="mb-4">
          <p className="text-sm font-medium mb-2">Formatting bans</p>
          <div className="flex flex-wrap gap-2">
            {BANNED_PHRASE_PRESETS.filter((p) => p.category === "formatting").map((preset) => (
              <ToggleChip
                key={preset.label}
                label={preset.label}
                active={voice.vocabularyBanned.includes(preset.label)}
                variant="ban"
                onClick={() => toggleBannedPhrase(preset.label)}
              />
            ))}
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          <input
            value={customBan}
            onChange={(e) => setCustomBan(e.target.value)}
            placeholder="Add a phrase to ban..."
            className="flex-1 px-3.5 py-2 rounded-3xl border-[1.5px] border-dashed border-[var(--border)] text-sm text-[var(--navy)] bg-transparent placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:border-solid focus:outline-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && customBan.trim()) {
                toggleBannedPhrase(customBan.trim());
                setCustomBan("");
              }
            }}
          />
          <button
            onClick={() => { if (customBan.trim()) { toggleBannedPhrase(customBan.trim()); setCustomBan(""); } }}
            className="px-4 py-2 rounded-3xl text-sm font-medium bg-[var(--white-deep)] text-[var(--navy-faint)] border border-[var(--border)] hover:bg-[var(--white-dark)]"
          >
            Add
          </button>
        </div>
      </Section>

      {/* Vocabulary & Patterns */}
      <Section label="Vocabulary & patterns">
        <div className="mb-6">
          <p className="text-sm font-medium mb-2">Preferred vocabulary</p>
          <div className="flex flex-wrap gap-2">
            {VOCAB_PRESETS.map((word) => (
              <ToggleChip
                key={word}
                label={word}
                active={voice.vocabularyPreferred.includes(word)}
                variant="use"
                onClick={() => togglePreferredVocab(word)}
              />
            ))}
          </div>
          <div className="flex gap-2 mt-3">
            <input
              value={customVocab}
              onChange={(e) => setCustomVocab(e.target.value)}
              placeholder="Add a term..."
              className="flex-1 px-3.5 py-2 rounded-3xl border-[1.5px] border-dashed border-[var(--border)] text-sm text-[var(--navy)] bg-transparent placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:border-solid focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && customVocab.trim()) {
                  togglePreferredVocab(customVocab.trim());
                  setCustomVocab("");
                }
              }}
            />
            <button
              onClick={() => { if (customVocab.trim()) { togglePreferredVocab(customVocab.trim()); setCustomVocab(""); } }}
              className="px-4 py-2 rounded-3xl text-sm font-medium bg-[var(--white-deep)] text-[var(--navy-faint)] border border-[var(--border)] hover:bg-[var(--white-dark)]"
            >
              Add
            </button>
          </div>
        </div>

        <div>
          <p className="text-sm font-medium mb-2">Sentence patterns to avoid</p>
          <div className="flex flex-wrap gap-2 mb-4">
            {PATTERN_PRESETS.map((preset) => (
              <ToggleChip
                key={preset.key}
                label={preset.label}
                active={voice.sentencePatternsBanned.some((p) => p.description === preset.description)}
                variant="ban"
                onClick={() => togglePattern(preset)}
              />
            ))}
          </div>
          <div className="space-y-2.5">
            {voice.sentencePatternsBanned.map((pattern, i) => (
              <div key={i} className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card-bg)]">
                <div className="flex justify-between items-start">
                  <p className="text-sm font-medium mb-1.5">{pattern.description}</p>
                  <button
                    onClick={() => updateVoice({ sentencePatternsBanned: voice.sentencePatternsBanned.filter((_, j) => j !== i) })}
                    className="text-[11px] text-[var(--navy-hint)] hover:text-[var(--rose-deep)] px-1.5 py-0.5 rounded"
                  >
                    remove
                  </button>
                </div>
                <p className="text-xs text-[var(--rose-deep)] leading-relaxed">BAD: &ldquo;{pattern.badExample}&rdquo;</p>
                <p className="text-xs text-[var(--sage-dark)] leading-relaxed">GOOD: &ldquo;{pattern.goodExample}&rdquo;</p>
              </div>
            ))}
          </div>
          <div className="mt-3 p-4 border-[1.5px] border-dashed border-[var(--border)] rounded-xl">
            <p className="text-xs font-medium text-[var(--navy-hint)] mb-2.5">Add custom pattern</p>
            <input
              value={newPattern.description}
              onChange={(e) => setNewPattern({ ...newPattern, description: e.target.value })}
              placeholder="Describe the pattern..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-light)] text-xs text-[var(--navy)] bg-[var(--card-bg)] mb-1.5 focus:border-[var(--rose)] focus:outline-none"
            />
            <input
              value={newPattern.badExample}
              onChange={(e) => setNewPattern({ ...newPattern, badExample: e.target.value })}
              placeholder='BAD: "..."'
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-light)] text-xs text-[var(--navy)] bg-[var(--card-bg)] mb-1.5 focus:border-[var(--rose)] focus:outline-none"
            />
            <input
              value={newPattern.goodExample}
              onChange={(e) => setNewPattern({ ...newPattern, goodExample: e.target.value })}
              placeholder='GOOD: "..."'
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-light)] text-xs text-[var(--navy)] bg-[var(--card-bg)] mb-1.5 focus:border-[var(--rose)] focus:outline-none"
            />
            <button onClick={addCustomPattern} className="px-4 py-2 rounded-3xl text-sm font-medium bg-[var(--white-deep)] text-[var(--navy-faint)] border border-[var(--border)] hover:bg-[var(--white-dark)] mt-1">
              Add pattern
            </button>
          </div>
        </div>
      </Section>

      {/* Content Pillars */}
      <Section label="Content pillars">
        <p className="text-[13px] text-[var(--navy-faint)] mb-4">Click presets to add. Each includes a structural template.</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {PILLAR_PRESETS.map((preset) => {
            const added = pillars.some((p) => p.label === preset.label);
            return (
              <button
                key={preset.label}
                onClick={() => !added && addPillarPreset(preset)}
                className={`px-4 py-2 rounded-3xl text-[13px] border-[1.5px] transition-all ${
                  added
                    ? "bg-[var(--sage-light)] text-[var(--sage-dark)] border-[var(--sage)] opacity-60 cursor-default"
                    : "bg-[var(--card-bg)] text-[var(--navy-faint)] border-[var(--border)] hover:border-[var(--navy-hint)] cursor-pointer"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <p className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--navy-hint)] mb-2"
          style={{ color: pillars.length >= 3 && pillars.length <= 7 ? "var(--sage)" : pillars.length > 7 ? "var(--rose)" : undefined }}
        >
          {pillars.length} pillar{pillars.length !== 1 ? "s" : ""} (aim for 3-7)
        </p>
        <div className="space-y-2.5">
          {pillars.map((pillar, i) => (
            <PillarCard
              key={pillar.id}
              pillar={pillar}
              onChange={(updated) => {
                const newPillars = [...pillars];
                newPillars[i] = updated;
                setPillars(newPillars);
              }}
              onRemove={() => setPillars(pillars.filter((_, j) => j !== i))}
            />
          ))}
        </div>
        <div className="flex gap-2 mt-3">
          <input
            value={newPillarName}
            onChange={(e) => setNewPillarName(e.target.value)}
            placeholder="Custom pillar name..."
            className="flex-1 px-3.5 py-2.5 rounded-3xl border-[1.5px] border-dashed border-[var(--border)] text-sm text-[var(--navy)] bg-transparent placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:border-solid focus:outline-none"
          />
          <button
            onClick={() => {
              if (newPillarName.trim()) {
                setPillars([...pillars, { id: uuid(), label: newPillarName.trim(), hint: "", structure: "" }]);
                setNewPillarName("");
              }
            }}
            className="px-4 py-2 rounded-3xl text-sm font-medium bg-[var(--white-deep)] text-[var(--navy-faint)] border border-[var(--border)] hover:bg-[var(--white-dark)]"
          >
            Add
          </button>
        </div>
      </Section>

      {/* Proof & CTAs */}
      <Section label="Proof & CTAs">
        <div className="mb-5">
          <label className="text-sm font-medium mb-1.5 block">Proof format</label>
          <textarea
            value={voice.proofFormat}
            onChange={(e) => updateVoice({ proofFormat: e.target.value })}
            rows={2}
            placeholder="How do you demonstrate credibility? Data, testimonials, credentials?"
            className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y"
          />
        </div>
        <div className="mb-5">
          <label className="text-sm font-medium mb-1.5 block">CTA style</label>
          <textarea
            value={voice.ctaStyle}
            onChange={(e) => updateVoice({ ctaStyle: e.target.value })}
            rows={2}
            placeholder="How do your posts typically end?"
            className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y"
          />
        </div>
        <div>
          <label className="text-sm font-medium mb-1.5 block">Unique constraints</label>
          <textarea
            value={voice.uniqueConstraints.join("\n")}
            onChange={(e) => updateVoice({ uniqueConstraints: e.target.value.split("\n").filter(Boolean) })}
            rows={3}
            placeholder="One per line, e.g. Always refer to the product as 'the platform', never 'the app'"
            className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y"
          />
        </div>
      </Section>

      {/* Save */}
      <div className="sticky bottom-0 bg-[var(--white)]/95 backdrop-blur-sm border-t border-[var(--border-light)] py-4 px-6 -mx-6 flex items-center justify-end gap-3">
        {saved && <span className="text-sm text-[var(--sage)]">Saved</span>}
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-8 py-2.5 rounded-3xl text-sm font-medium bg-[var(--rose)] text-white hover:translate-y-[-1px] disabled:opacity-50 transition-transform"
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-8 pb-8 border-b border-[var(--border-light)]">
      <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-[1.5px] uppercase text-[var(--rose)] font-medium mb-4">
        {label}
      </p>
      {children}
    </div>
  );
}

function PillarCard({ pillar, onChange, onRemove }: { pillar: Pillar; onChange: (p: Pillar) => void; onRemove: () => void }) {
  const [structureOpen, setStructureOpen] = useState(!!pillar.structure);

  return (
    <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card-bg)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <p className="text-sm font-medium mb-0.5">{pillar.label}</p>
          <input
            value={pillar.hint}
            onChange={(e) => onChange({ ...pillar, hint: e.target.value })}
            placeholder="Description..."
            className="w-full border-none bg-transparent text-xs text-[var(--navy-faint)] p-0 focus:text-[var(--navy)] focus:outline-none"
          />
          <div className="mt-2.5 pt-2.5 border-t border-[var(--border-light)]">
            <button
              onClick={() => setStructureOpen(!structureOpen)}
              className="text-[11px] font-medium text-[var(--rose)] flex items-center gap-1"
            >
              Structure template
              <span className="text-[13px] transition-transform" style={{ transform: structureOpen ? "rotate(45deg)" : "none" }}>+</span>
            </button>
            {structureOpen && (
              <textarea
                value={pillar.structure}
                onChange={(e) => onChange({ ...pillar, structure: e.target.value })}
                placeholder="How should posts be structured?"
                rows={4}
                className="w-full mt-2 px-3 py-2.5 rounded-xl border border-[var(--border-light)] text-xs text-[var(--navy)] bg-[var(--card-bg)] resize-y min-h-[80px] focus:border-[var(--rose)] focus:outline-none leading-relaxed"
              />
            )}
          </div>
        </div>
        <button onClick={onRemove} className="text-[11px] text-[var(--navy-hint)] hover:text-[var(--rose-deep)] px-1.5 py-0.5 rounded flex-shrink-0">
          remove
        </button>
      </div>
    </div>
  );
}
