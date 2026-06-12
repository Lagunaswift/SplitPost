"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { VoicePageSkeleton } from "@/components/ui/skeleton";
import { getProject, updateProject } from "@/lib/db";
import { Project, Voice, Pillar, SentencePattern, VoiceSources, CarouselBranding, ReelStyle, REEL_STYLES } from "@/lib/types";
import { getEffectivePlanLimits } from "@/lib/plan-resolver";
import { getDefaultCarouselBranding } from "@/lib/carousel-branding";
import { BrandingPanel } from "@/components/carousel/BrandingPanel";
import { useDebounce } from "@/hooks/useDebounce";

import { ProvenanceBadge } from "@/components/ui/ProvenanceBadge";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { ApiError } from "@/lib/api-error-client";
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
  const { user, firebaseUser } = useAuth();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [voice, setVoice] = useState<Voice | null>(null);
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [voiceSources, setVoiceSources] = useState<VoiceSources>({});
  const [carouselBranding, setCarouselBranding] = useState<CarouselBranding | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "error">("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [saveError, setSaveError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const initialLoadDone = useRef(false);
  const saveRetries = useRef(0);

  // Custom inputs
  const [customBan, setCustomBan] = useState("");
  const [customVocab, setCustomVocab] = useState("");
  const [customAuthorityModel, setCustomAuthorityModel] = useState("");
  const [newPattern, setNewPattern] = useState<SentencePattern>({ description: "", badExample: "", goodExample: "" });
  const [newPillarName, setNewPillarName] = useState("");
  const [leonardoStyle, setLeonardoStyle] = useState("");
  const [reelStyle, setReelStyle] = useState<ReelStyle>("talking-head");

  useEffect(() => {
    if (!user || !id) return;
    getProject(id).then((p) => {
      if (p) {
        setProject(p);
        setVoice(p.voice);
        setPillars(p.pillars);
        setVoiceSources(p.voiceSources ?? {});
        setCarouselBranding(p.carouselBranding || getDefaultCarouselBranding(p.color));
        setLeonardoStyle(p.leonardoStyle || "");
        setReelStyle(p.reelStyle || "talking-head");
        const matchedModel = AUTHORITY_MODELS.find((m) => m.label === p.voice.authorityModel);
        if (!matchedModel && p.voice.authorityModel) {
          setCustomAuthorityModel(p.voice.authorityModel);
        }
      }
      setLoading(false);
      // Delay setting initialLoadDone to skip the first debounce cycle
      setTimeout(() => { initialLoadDone.current = true; }, 2000);
    });
  }, [user, id]);

  // Auto-save: debounce voice state changes and persist
  const savePayload = useMemo(
    () => JSON.stringify({ voice, pillars, voiceSources, carouselBranding, leonardoStyle, reelStyle }),
    [voice, pillars, voiceSources, carouselBranding, leonardoStyle, reelStyle]
  );
  const debouncedPayload = useDebounce(savePayload, 1500);

  const performSave = useCallback(async () => {
    if (!voice || !project) return;
    setSaving(true);
    setSaveError(null);
    const finalVoice = { ...voice };
    if (customAuthorityModel) finalVoice.authorityModel = customAuthorityModel;
    const cleanedPillars = pillars.map(({ generatingStructure: _, ...p }) => p);
    try {
      await updateProject(project.id, {
        voice: finalVoice,
        pillars: cleanedPillars,
        voiceSources,
        ...(carouselBranding && { carouselBranding }),
        leonardoStyle,
        reelStyle,
      });
      setSaveState("saved");
      setLastSavedAt(new Date());
      saveRetries.current = 0;
    } catch {
      setSaveState("error");
      setSaveError({ error: "Failed to save voice settings. Please try again.", code: "UNKNOWN" });
    } finally {
      setSaving(false);
    }
  }, [voice, pillars, voiceSources, carouselBranding, leonardoStyle, reelStyle, customAuthorityModel, project]);

  useEffect(() => {
    if (!initialLoadDone.current || !project || !voice) return;
    performSave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedPayload]);

  useEffect(() => {
    if (saveState !== "error") return;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    if (saveRetries.current < 2) {
      saveRetries.current++;
      retryTimer = setTimeout(() => performSave(), 3000);
    }
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", handler);
    return () => { if (retryTimer) clearTimeout(retryTimer); window.removeEventListener("beforeunload", handler); };
  }, [saveState, performSave]);

  // "Saved X ago" display
  const [savedAgoText, setSavedAgoText] = useState("");
  useEffect(() => {
    if (!lastSavedAt) return;
    const update = () => {
      const secs = Math.floor((Date.now() - lastSavedAt.getTime()) / 1000);
      if (secs < 5) setSavedAgoText("Saved just now");
      else if (secs < 60) setSavedAgoText(`Saved ${secs}s ago`);
      else setSavedAgoText(`Saved ${Math.floor(secs / 60)}m ago`);
    };
    update();
    const interval = setInterval(update, 10000);
    return () => clearInterval(interval);
  }, [lastSavedAt]);

  if (loading) {
    return <VoicePageSkeleton />;
  }

  if (!project || !voice) {
    return <div className="text-center py-20 text-[var(--navy-faint)]">Project not found.</div>;
  }

  const updateVoice = (partial: Partial<Voice>) => setVoice((v) => (v ? { ...v, ...partial } : v));

  const clearProvenance = (field: keyof VoiceSources) => {
    setVoiceSources((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSave = () => performSave();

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

  const pillarLimit = user ? getEffectivePlanLimits(user).limits.pillars : 3;
  const atPillarLimit = pillars.length >= pillarLimit;

  const addPillarPreset = (preset: typeof PILLAR_PRESETS[number]) => {
    if (atPillarLimit) return;
    if (pillars.find((p) => p.label === preset.label)) return;
    setPillars([...pillars, { id: uuid(), ...preset }]);
  };

  const addCustomPillar = async () => {
    const trimmed = newPillarName.trim();
    if (!trimmed || atPillarLimit) return;

    const newId = uuid();
    const newPillar: Pillar = {
      id: newId,
      label: trimmed,
      hint: "",
      structure: "",
      generatingStructure: true,
    };

    setPillars((prev) => [...prev, newPillar]);
    setNewPillarName("");

    try {
      const token = await firebaseUser?.getIdToken();
      const res = await fetch("/api/generate-pillar-structure", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          label: trimmed,
          hint: "",
          projectName: project.name,
          projectDescription: project.description,
          voiceTone: voice.toneDescription,
        }),
      });

      const data = await res.json();
      setPillars((prev) =>
        prev.map((p) =>
          p.id === newId
            ? { ...p, structure: data.structure ?? "", generatingStructure: false }
            : p
        )
      );
    } catch {
      setPillars((prev) =>
        prev.map((p) =>
          p.id === newId ? { ...p, generatingStructure: false } : p
        )
      );
    }
  };

  return (
    <>
    <div className="mx-auto max-w-4xl pb-20">
      <div className="flex items-center justify-between mb-8">
        <div>
          <button onClick={() => router.back()} className="text-body-sm text-[var(--navy-faint)] hover:text-[var(--navy)] mb-2">
            &larr; Back to project
          </button>
          <h1 className="font-display text-h3">Voice Profile</h1>
          <p className="text-body-sm text-[var(--navy-faint)] mt-1">{project.name}</p>
        </div>
      </div>

      {/* Authority Model */}
      <Section label="Voice identity" tourId="voice-identity">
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
        <div className="mt-default">
          <label className="text-h6 mb-1.5 block relative">
            Tone description
            {voiceSources.toneDescription && (
              <ProvenanceBadge source={voiceSources.toneDescription} onClear={() => clearProvenance("toneDescription")} />
            )}
          </label>
          <textarea
            value={voice.toneDescription}
            onChange={(e) => updateVoice({ toneDescription: e.target.value })}
            rows={2}
            placeholder="Describe your brand's personality in one sentence"
            className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y"
          />
        </div>
        <div className="mt-4">
          <label className="text-h6 mb-1.5 block">Formality</label>
          <SingleSelectRow
            options={["Casual", "Conversational", "Professional", "Academic"]}
            selected={voice.formality.charAt(0).toUpperCase() + voice.formality.slice(1)}
            onChange={(v) => updateVoice({ formality: v.toLowerCase() as Voice["formality"] })}
          />
        </div>
        <div className="mt-4">
          <label className="text-h6 mb-1.5 block">Person</label>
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
      <Section label="Language rules" tourId="voice-language">
        <div className="space-y-5">
          <div>
            <label className="text-h6 mb-1.5 block">Contractions</label>
            <SingleSelectRow
              options={["Allow", "No contractions"]}
              selected={voice.contractions ? "Allow" : "No contractions"}
              onChange={(v) => updateVoice({ contractions: v === "Allow" })}
            />
          </div>
          <div>
            <label className="text-h6 mb-1.5 block">Spelling</label>
            <SingleSelectRow
              options={["American English", "British English"]}
              selected={voice.spellingConvention === "british" ? "British English" : "American English"}
              onChange={(v) => updateVoice({ spellingConvention: v === "British English" ? "british" : "american" })}
            />
          </div>
          <div>
            <label className="text-h6 mb-1.5 block">Emoji</label>
            <SingleSelectRow
              options={["Never", "Sparingly", "Frequently"]}
              selected={voice.emojiUse.charAt(0).toUpperCase() + voice.emojiUse.slice(1)}
              onChange={(v) => updateVoice({ emojiUse: v.toLowerCase() as Voice["emojiUse"] })}
            />
          </div>
          <div>
            <label className="text-h6 mb-1.5 block">Exclamation marks</label>
            <SingleSelectRow
              options={["Never", "Rare", "Frequent"]}
              selected={voice.exclamationMarks.charAt(0).toUpperCase() + voice.exclamationMarks.slice(1)}
              onChange={(v) => updateVoice({ exclamationMarks: v.toLowerCase() as Voice["exclamationMarks"] })}
            />
          </div>
          <div>
            <label className="text-h6 mb-1.5 block">Hashtags</label>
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
            <label className="text-h6 mb-1.5 block">Bold emphasis</label>
            <SingleSelectRow
              options={["No bold", "Sparingly", "Key phrases"]}
              selected={voice.boldEmphasis ? "Sparingly" : "No bold"}
              onChange={(v) => updateVoice({ boldEmphasis: v !== "No bold" })}
            />
          </div>
        </div>
      </Section>

      {/* Banned Phrases */}
      <Section label="Banned phrases" tourId="voice-banned">
        <p className="text-body-sm text-[var(--navy-faint)] mb-4">Click to toggle. Add custom bans below.</p>
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-h6">AI filler phrases</p>
            <button
              onClick={() => {
                const fillerLabels = BANNED_PHRASE_PRESETS.filter((p) => p.category === "filler").map((p) => p.label);
                const allSelected = fillerLabels.every((l) => voice.vocabularyBanned.includes(l));
                if (allSelected) {
                  updateVoice({ vocabularyBanned: voice.vocabularyBanned.filter((b) => !fillerLabels.includes(b)) });
                } else {
                  const toAdd = fillerLabels.filter((l) => !voice.vocabularyBanned.includes(l));
                  updateVoice({ vocabularyBanned: [...voice.vocabularyBanned, ...toAdd] });
                }
              }}
              className="text-caption text-[var(--rose)] hover:text-[var(--rose-deep)] transition-colors"
            >
              {BANNED_PHRASE_PRESETS.filter((p) => p.category === "filler").every((p) => voice.vocabularyBanned.includes(p.label)) ? "Deselect all" : "Select all"}
            </button>
          </div>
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
          <div className="flex items-center justify-between mb-2">
            <p className="text-h6">Formatting bans</p>
            <button
              onClick={() => {
                const fmtLabels = BANNED_PHRASE_PRESETS.filter((p) => p.category === "formatting").map((p) => p.label);
                const allSelected = fmtLabels.every((l) => voice.vocabularyBanned.includes(l));
                if (allSelected) {
                  updateVoice({ vocabularyBanned: voice.vocabularyBanned.filter((b) => !fmtLabels.includes(b)) });
                } else {
                  const toAdd = fmtLabels.filter((l) => !voice.vocabularyBanned.includes(l));
                  updateVoice({ vocabularyBanned: [...voice.vocabularyBanned, ...toAdd] });
                }
              }}
              className="text-caption text-[var(--rose)] hover:text-[var(--rose-deep)] transition-colors"
            >
              {BANNED_PHRASE_PRESETS.filter((p) => p.category === "formatting").every((p) => voice.vocabularyBanned.includes(p.label)) ? "Deselect all" : "Select all"}
            </button>
          </div>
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
            className="flex-1 px-3.5 py-2 rounded-3xl border-[1.5px] border-dashed border-[var(--border)] text-body-sm text-[var(--navy)] bg-transparent placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:border-solid focus:outline-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && customBan.trim()) {
                toggleBannedPhrase(customBan.trim());
                setCustomBan("");
              }
            }}
          />
          <button
            onClick={() => { if (customBan.trim()) { toggleBannedPhrase(customBan.trim()); setCustomBan(""); } }}
            className="px-4 py-2 rounded-3xl text-h6 bg-[var(--white-deep)] text-[var(--navy-faint)] border border-[var(--border)] hover:bg-[var(--white-dark)]"
          >
            Add
          </button>
        </div>
      </Section>

      {/* Vocabulary & Patterns */}
      <Section label="Vocabulary & patterns" tourId="voice-vocab">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-h6 relative">
              Preferred vocabulary
              {voiceSources.vocabularyPreferred && (
                <ProvenanceBadge source={voiceSources.vocabularyPreferred} onClear={() => clearProvenance("vocabularyPreferred")} />
              )}
            </p>
            <button
              onClick={() => {
                const allSelected = VOCAB_PRESETS.every((w) => voice.vocabularyPreferred.includes(w));
                if (allSelected) {
                  updateVoice({ vocabularyPreferred: voice.vocabularyPreferred.filter((w) => !VOCAB_PRESETS.includes(w)) });
                } else {
                  const toAdd = VOCAB_PRESETS.filter((w) => !voice.vocabularyPreferred.includes(w));
                  updateVoice({ vocabularyPreferred: [...voice.vocabularyPreferred, ...toAdd] });
                }
              }}
              className="text-caption text-[var(--rose)] hover:text-[var(--rose-deep)] transition-colors"
            >
              {VOCAB_PRESETS.every((w) => voice.vocabularyPreferred.includes(w)) ? "Deselect all" : "Select all"}
            </button>
          </div>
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
              className="flex-1 px-3.5 py-2 rounded-3xl border-[1.5px] border-dashed border-[var(--border)] text-body-sm text-[var(--navy)] bg-transparent placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:border-solid focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && customVocab.trim()) {
                  togglePreferredVocab(customVocab.trim());
                  setCustomVocab("");
                }
              }}
            />
            <button
              onClick={() => { if (customVocab.trim()) { togglePreferredVocab(customVocab.trim()); setCustomVocab(""); } }}
              className="px-4 py-2 rounded-3xl text-h6 bg-[var(--white-deep)] text-[var(--navy-faint)] border border-[var(--border)] hover:bg-[var(--white-dark)]"
            >
              Add
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-h6">Sentence patterns to avoid</p>
            <button
              onClick={() => {
                const allSelected = PATTERN_PRESETS.every((p) => voice.sentencePatternsBanned.some((bp) => bp.description === p.description));
                if (allSelected) {
                  const presetDescs = PATTERN_PRESETS.map((p) => p.description);
                  updateVoice({ sentencePatternsBanned: voice.sentencePatternsBanned.filter((p) => !presetDescs.includes(p.description)) });
                } else {
                  const existing = voice.sentencePatternsBanned.map((p) => p.description);
                  const toAdd = PATTERN_PRESETS.filter((p) => !existing.includes(p.description)).map((p) => ({
                    description: p.description,
                    badExample: p.badExample,
                    goodExample: p.goodExample,
                  }));
                  updateVoice({ sentencePatternsBanned: [...voice.sentencePatternsBanned, ...toAdd] });
                }
              }}
              className="text-caption text-[var(--rose)] hover:text-[var(--rose-deep)] transition-colors"
            >
              {PATTERN_PRESETS.every((p) => voice.sentencePatternsBanned.some((bp) => bp.description === p.description)) ? "Deselect all" : "Select all"}
            </button>
          </div>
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
                  <p className="text-h6 mb-1.5">{pattern.description}</p>
                  <button
                    onClick={() => updateVoice({ sentencePatternsBanned: voice.sentencePatternsBanned.filter((_, j) => j !== i) })}
                    className="text-overline text-[var(--navy-hint)] hover:text-[var(--rose-deep)] px-1.5 py-0.5 rounded"
                  >
                    remove
                  </button>
                </div>
                <p className="text-caption text-[var(--rose-deep)] leading-relaxed">BAD: &ldquo;{pattern.badExample}&rdquo;</p>
                <p className="text-caption text-[var(--sage-dark)] leading-relaxed">GOOD: &ldquo;{pattern.goodExample}&rdquo;</p>
              </div>
            ))}
          </div>
          <div className="mt-3 p-4 border-[1.5px] border-dashed border-[var(--border)] rounded-xl">
            <p className="text-caption font-medium text-[var(--navy-hint)] mb-2.5">Add custom pattern</p>
            <input
              value={newPattern.description}
              onChange={(e) => setNewPattern({ ...newPattern, description: e.target.value })}
              placeholder="Describe the pattern..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-light)] text-caption text-[var(--navy)] bg-[var(--card-bg)] mb-1.5 focus:border-[var(--rose)] focus:outline-none"
            />
            <input
              value={newPattern.badExample}
              onChange={(e) => setNewPattern({ ...newPattern, badExample: e.target.value })}
              placeholder='BAD: "..."'
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-light)] text-caption text-[var(--navy)] bg-[var(--card-bg)] mb-1.5 focus:border-[var(--rose)] focus:outline-none"
            />
            <input
              value={newPattern.goodExample}
              onChange={(e) => setNewPattern({ ...newPattern, goodExample: e.target.value })}
              placeholder='GOOD: "..."'
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-light)] text-caption text-[var(--navy)] bg-[var(--card-bg)] mb-1.5 focus:border-[var(--rose)] focus:outline-none"
            />
            <button onClick={addCustomPattern} className="px-4 py-2 rounded-3xl text-h6 bg-[var(--white-deep)] text-[var(--navy-faint)] border border-[var(--border)] hover:bg-[var(--white-dark)] mt-1">
              Add pattern
            </button>
          </div>
        </div>
      </Section>

      {/* Content Pillars */}
      <Section label="Content pillars" tourId="voice-pillars">
        <p className="text-body-sm text-[var(--navy-faint)] mb-4">Click presets to add. Each includes a structural template.</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {PILLAR_PRESETS.map((preset) => {
            const added = pillars.some((p) => p.label === preset.label);
            return (
              <button
                key={preset.label}
                onClick={() => !added && addPillarPreset(preset)}
                className={`px-4 py-2 rounded-3xl text-body-sm border-[1.5px] transition-all ${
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
        <p className="font-mono text-overline text-[var(--navy-hint)] mb-2"
          style={{ color: pillars.length >= 3 && pillars.length <= pillarLimit ? "var(--sage)" : undefined }}
        >
          {pillars.length}/{pillarLimit} pillar{pillars.length !== 1 ? "s" : ""}
          {pillars.length < 3 && " (aim for 3-7)"}
        </p>
        {atPillarLimit && pillarLimit !== Infinity && pillars.length >= pillarLimit && (
          <p className="text-overline text-[var(--navy-faint)] mb-2">
            {pillarLimit} pillars is the maximum for your plan.
            {pillarLimit < 7 ? " Upgrade to add more pillars." : " Consider retiring an existing pillar before adding a new one."}
          </p>
        )}
        {/* Generating pillars (loading state) */}
        {pillars.filter((p) => p.generatingStructure).length > 0 && (
          <div className="space-y-2 mb-2.5">
            {pillars.filter((p) => p.generatingStructure).map((pillar) => (
              <div
                key={pillar.id}
                className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] overflow-hidden"
              >
                <div className="flex items-center gap-3">
                  <span className="h-3.5 w-3.5 rounded-full border-2 border-[var(--rose)] border-t-transparent animate-spin flex-shrink-0" />
                  <span className="text-h6">{pillar.label}</span>
                  <span className="text-caption text-[var(--navy-faint)] italic">Generating structure...</span>
                </div>
                <div className="mt-2 h-0.5 bg-gradient-to-r from-[var(--rose-light)] via-[var(--rose)] to-[var(--rose-light)] bg-[length:200%_100%] animate-[shimmer_1.5s_ease-in-out_infinite]" />
              </div>
            ))}
          </div>
        )}
        <div className="space-y-2.5">
          {pillars.filter((p) => !p.generatingStructure).map((pillar) => (
            <PillarCard
              key={pillar.id}
              pillar={pillar}
              onChange={(updated) => {
                setPillars((prev) => prev.map((p) => p.id === updated.id ? updated : p));
              }}
              onRemove={() => setPillars((prev) => prev.filter((p) => p.id !== pillar.id))}
            />
          ))}
        </div>
        <div className="flex gap-2 mt-3">
          <input
            value={newPillarName}
            onChange={(e) => setNewPillarName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustomPillar()}
            placeholder={atPillarLimit ? "Pillar limit reached" : "Custom pillar name..."}
            disabled={atPillarLimit}
            className="flex-1 px-3.5 py-2.5 rounded-3xl border-[1.5px] border-dashed border-[var(--border)] text-body-sm text-[var(--navy)] bg-transparent placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:border-solid focus:outline-none disabled:opacity-50"
          />
          <button
            disabled={atPillarLimit || !newPillarName.trim()}
            onClick={addCustomPillar}
            className="px-4 py-2 rounded-3xl text-h6 bg-[var(--white-deep)] text-[var(--navy-faint)] border border-[var(--border)] hover:bg-[var(--white-dark)] disabled:opacity-50"
          >
            Add
          </button>
        </div>
      </Section>

      {/* Proof & CTAs */}
      <Section label="Proof & CTAs" tourId="voice-proof">
        <div className="mb-5">
          <label className="text-h6 mb-1.5 block relative">
            Proof format
            {voiceSources.proofFormat && (
              <ProvenanceBadge source={voiceSources.proofFormat} onClear={() => clearProvenance("proofFormat")} />
            )}
          </label>
          <textarea
            value={voice.proofFormat}
            onChange={(e) => updateVoice({ proofFormat: e.target.value })}
            rows={2}
            placeholder="How do you demonstrate credibility? Data, testimonials, credentials?"
            className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y"
          />
        </div>
        <div className="mb-5">
          <label className="text-h6 mb-1.5 block relative">
            CTA style
            {voiceSources.ctaStyle && (
              <ProvenanceBadge source={voiceSources.ctaStyle} onClear={() => clearProvenance("ctaStyle")} />
            )}
          </label>
          <textarea
            value={voice.ctaStyle}
            onChange={(e) => updateVoice({ ctaStyle: e.target.value })}
            rows={2}
            placeholder="How do your posts typically end?"
            className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y"
          />
        </div>
        <div>
          <label className="text-h6 mb-1.5 block">Unique constraints</label>
          <textarea
            value={voice.uniqueConstraints.join("\n")}
            onChange={(e) => updateVoice({ uniqueConstraints: e.target.value.split("\n").filter(Boolean) })}
            rows={3}
            placeholder="One per line, e.g. Always refer to the product as 'the platform', never 'the app'"
            className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none resize-y"
          />
        </div>
      </Section>

      {/* Leonardo Visual Style */}
      <Section label="Image Prompt Style">
        <p className="text-caption text-[var(--navy-hint)] mb-2">
          Describe the visual style you want for Leonardo.ai image prompts. This applies to all platforms.
        </p>
        <input
          type="text"
          value={leonardoStyle}
          onChange={(e) => setLeonardoStyle(e.target.value)}
          placeholder="e.g., Clean editorial photography, warm lighting, muted earth tones"
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
        />
      </Section>

      {/* Reel Style */}
      <Section label="Reel Style">
        <p className="text-caption text-[var(--navy-hint)] mb-2">
          Controls how your Instagram Reel scripts are structured — visual direction, CTA approach, and filming instructions.
        </p>
        <SingleSelectRow
          options={REEL_STYLES.map((s) => s.label)}
          selected={REEL_STYLES.find((s) => s.id === reelStyle)?.label || "Talking Head"}
          onChange={(label) => {
            const match = REEL_STYLES.find((s) => s.label === label);
            if (match) setReelStyle(match.id);
          }}
        />
        <p className="text-caption text-[var(--navy-faint)] mt-2">
          {REEL_STYLES.find((s) => s.id === reelStyle)?.description}
        </p>
      </Section>

      {/* Carousel Style */}
      {carouselBranding && (
        <Section label="Carousel Style" tourId="voice-carousel">
          <BrandingPanel branding={carouselBranding} onChange={setCarouselBranding} />
        </Section>
      )}

      {/* Save */}
      {saveError && (
        <ErrorBanner
          error={saveError}
          route="/dashboard/voice"
          projectId={id}
          onDismiss={() => setSaveError(null)}
          className="mb-4"
        />
      )}
    </div>
      <div className="sticky bottom-0 left-0 right-0 bg-[var(--white)]/95 backdrop-blur-sm border-t border-[var(--border-light)] py-4 px-6">
        <div className="mx-auto max-w-4xl flex items-center justify-between">
        <button
          onClick={() => router.push(`/dashboard/projects/${id}`)}
          className="px-6 py-2.5 rounded-3xl text-h6 text-[var(--navy)] border border-[var(--border)] hover:translate-y-[-1px] hover:bg-[var(--cream)] transition-transform"
        >
          Back to project
        </button>
        <div className="flex items-center gap-3">
          {saving && <span className="text-body-sm text-[var(--navy-hint)]">Saving...</span>}
          {!saving && saveState === "saved" && savedAgoText && (
            <span className="text-body-sm text-[var(--sage)]">{savedAgoText}</span>
          )}
          {!saving && saveState === "error" && (
            <span className="text-body-sm text-[var(--rose-deep)]">Save failed</span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-8 py-2.5 rounded-3xl text-h6 bg-[var(--rose)] text-white hover:translate-y-[-1px] disabled:opacity-50 transition-transform"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
        </div>
      </div>
    </>
  );
}

function Section({ label, children, tourId }: { label: string; children: React.ReactNode; tourId?: string }) {
  return (
    <div className="mb-8 pb-8 border-b border-[var(--border-light)]" {...(tourId ? { "data-tour": tourId } : {})}>
      <p className="font-mono text-overline uppercase text-[var(--rose)] mb-4">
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
          <p className="text-h6 mb-0.5">{pillar.label}</p>
          <input
            value={pillar.hint}
            onChange={(e) => onChange({ ...pillar, hint: e.target.value })}
            placeholder="List 6-8 topic angles, e.g. sleep quality, stress load, deload timing, nutrition, age-related changes"
            className="w-full border-none bg-transparent text-caption text-[var(--navy-faint)] p-0 focus:text-[var(--navy)] focus:outline-none"
          />
          {pillar.hint && (pillar.hint.split(",").length - 1) < 4 && (
            <p className="text-overline text-amber-500 mt-1">Broader hints produce more varied output — try listing 6-8 topic angles</p>
          )}
          <div className="mt-2.5 pt-2.5 border-t border-[var(--border-light)]">
            <button
              onClick={() => setStructureOpen(!structureOpen)}
              className="text-overline text-[var(--rose)] flex items-center gap-1"
            >
              Structure template
              <span className="text-body-sm transition-transform" style={{ transform: structureOpen ? "rotate(45deg)" : "none" }}>+</span>
            </button>
            {structureOpen && (
              <textarea
                value={pillar.structure}
                onChange={(e) => onChange({ ...pillar, structure: e.target.value })}
                placeholder="How should posts be structured?"
                rows={4}
                className="w-full mt-2 px-3 py-2.5 rounded-xl border border-[var(--border-light)] text-caption text-[var(--navy)] bg-[var(--card-bg)] resize-y min-h-[80px] focus:border-[var(--rose)] focus:outline-none leading-relaxed"
              />
            )}
          </div>
        </div>
        <button onClick={onRemove} className="text-overline text-[var(--navy-hint)] hover:text-[var(--rose-deep)] px-1.5 py-0.5 rounded flex-shrink-0">
          remove
        </button>
      </div>
    </div>
  );
}
