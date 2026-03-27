"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { v4 as uuid } from "uuid";
import { useAuth } from "@/lib/auth-context";
import { createProject } from "@/lib/db";
import { Voice, Pillar, Project, SentencePattern, getDefaultVoice } from "@/lib/types";
import { ProjectBasics } from "@/components/onboarding/steps/ProjectBasics";
import { PathSelect } from "@/components/onboarding/steps/PathSelect";
import { VoiceIdentity } from "@/components/onboarding/steps/VoiceIdentity";
import { LanguageRules } from "@/components/onboarding/steps/LanguageRules";
import { BannedPhrases } from "@/components/onboarding/steps/BannedPhrases";
import { VocabPatterns } from "@/components/onboarding/steps/VocabPatterns";
import { ContentPillars } from "@/components/onboarding/steps/ContentPillars";
import { ProofCTAs } from "@/components/onboarding/steps/ProofCTAs";
import { PasteContent } from "@/components/onboarding/steps/PasteContent";
import { ReviewProfile } from "@/components/onboarding/steps/ReviewProfile";

interface OnboardingState {
  selectedPath: "guided" | "extract";
  currentStepIndex: number;
  projectName: string;
  projectDescription: string;
  websiteUrl: string;
  brandColour: string;
  voice: Voice;
  pillars: Pillar[];
  extractedContent: string;
  isExtracting: boolean;
  customAuthorityModel: string;
}

const PATH_A_STEPS = [
  "basics",
  "path-select",
  "a-voice",
  "a-language",
  "a-banned",
  "a-vocab",
  "pillars",
  "proof",
] as const;

const PATH_B_STEPS = [
  "basics",
  "path-select",
  "b-paste",
  "b-review",
  "pillars",
  "proof",
] as const;

type StepId = (typeof PATH_A_STEPS)[number] | (typeof PATH_B_STEPS)[number];

const STEP_META: Record<StepId, { title: string; subtitle: string }> = {
  basics: {
    title: "Project basics",
    subtitle: "Tell us about your brand or project.",
  },
  "path-select": {
    title: "How should we build your voice?",
    subtitle: "Choose the path that works best for you.",
  },
  "a-voice": {
    title: "Voice identity",
    subtitle: "Define the personality behind your content.",
  },
  "a-language": {
    title: "Language rules",
    subtitle: "Set the micro-rules that make your writing distinctly yours.",
  },
  "a-banned": {
    title: "Banned phrases",
    subtitle: "Words and phrases that should never appear in your content.",
  },
  "a-vocab": {
    title: "Vocabulary and patterns",
    subtitle: "Preferred words and sentence patterns to avoid.",
  },
  pillars: {
    title: "Content pillars",
    subtitle: "The recurring topics and angles you post about.",
  },
  proof: {
    title: "Proof and CTAs",
    subtitle: "How you demonstrate credibility and close your posts.",
  },
  "b-paste": {
    title: "Paste your content",
    subtitle: "We will analyse your writing to build your voice profile.",
  },
  "b-review": {
    title: "Review your voice profile",
    subtitle: "Check and adjust what we extracted from your writing.",
  },
};

export function OnboardingWizard() {
  const { user } = useAuth();
  const router = useRouter();

  const [state, setState] = useState<OnboardingState>({
    selectedPath: "guided",
    currentStepIndex: 0,
    projectName: "",
    projectDescription: "",
    websiteUrl: "",
    brandColour: "#C47A8A",
    voice: getDefaultVoice(),
    pillars: [],
    extractedContent: "",
    isExtracting: false,
    customAuthorityModel: "",
  });

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const steps = state.selectedPath === "guided" ? PATH_A_STEPS : PATH_B_STEPS;
  const currentStep = steps[state.currentStepIndex];
  const meta = STEP_META[currentStep];
  const totalSteps = steps.length;
  const isLastStep = state.currentStepIndex === totalSteps - 1;

  const update = (partial: Partial<OnboardingState>) => {
    setState((prev) => ({ ...prev, ...partial }));
  };

  const updateVoice = (partial: Partial<Voice>) => {
    setState((prev) => ({ ...prev, voice: { ...prev.voice, ...partial } }));
  };

  const goBack = () => {
    if (state.currentStepIndex > 0) {
      update({ currentStepIndex: state.currentStepIndex - 1 });
    }
  };

  const goNext = () => {
    if (!isLastStep) {
      update({ currentStepIndex: state.currentStepIndex + 1 });
    }
  };

  const skipToStep = (stepId: StepId) => {
    const idx = (steps as readonly string[]).indexOf(stepId);
    if (idx !== -1) {
      update({ currentStepIndex: idx });
    }
  };

  const handlePathChange = (path: "guided" | "extract") => {
    update({ selectedPath: path, currentStepIndex: 1 });
  };

  const handleAnalyse = async () => {
    update({ isExtracting: true });
    try {
      const res = await fetch("/api/extract-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: state.extractedContent }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.voice) {
          updateVoice(data.voice);
        }
      }
    } catch {
      // Silently handle — user can manually fill in review step
    } finally {
      update({ isExtracting: false });
      goNext();
    }
  };

  const handleCreate = async () => {
    if (!user) return;
    setSaving(true);
    setSaveError("");

    const finalVoice: Voice = {
      ...state.voice,
      authorityModel:
        state.customAuthorityModel || state.voice.authorityModel,
    };

    const project: Project = {
      id: uuid(),
      userId: user.id,
      name: state.projectName,
      description: state.projectDescription,
      websiteUrl: state.websiteUrl,
      color: state.brandColour,
      createdAt: new Date().toISOString(),
      voice: finalVoice,
      pillars: state.pillars,
      platforms: [],
    };

    const error = await createProject(project);
    if (error) {
      setSaveError(error);
      setSaving(false);
      return;
    }
    router.push(`/dashboard/projects/${project.id}`);
  };

  const renderStep = () => {
    switch (currentStep) {
      case "basics":
        return (
          <ProjectBasics
            projectName={state.projectName}
            onProjectNameChange={(v) => update({ projectName: v })}
            projectDescription={state.projectDescription}
            onProjectDescriptionChange={(v) => update({ projectDescription: v })}
            websiteUrl={state.websiteUrl}
            onWebsiteUrlChange={(v) => update({ websiteUrl: v })}
            brandColour={state.brandColour}
            onBrandColourChange={(v) => update({ brandColour: v })}
          />
        );
      case "path-select":
        return (
          <PathSelect
            selectedPath={state.selectedPath}
            onPathChange={handlePathChange}
          />
        );
      case "a-voice":
        return (
          <VoiceIdentity
            voice={state.voice}
            onVoiceChange={updateVoice}
            customAuthorityModel={state.customAuthorityModel}
            onCustomAuthorityModelChange={(v) => update({ customAuthorityModel: v })}
            onSkipAhead={() => skipToStep("pillars")}
          />
        );
      case "a-language":
        return (
          <LanguageRules voice={state.voice} onVoiceChange={updateVoice} />
        );
      case "a-banned":
        return (
          <BannedPhrases
            bannedPhrases={state.voice.vocabularyBanned}
            onBannedPhrasesChange={(phrases) =>
              updateVoice({ vocabularyBanned: phrases })
            }
          />
        );
      case "a-vocab":
        return (
          <VocabPatterns
            preferredVocab={state.voice.vocabularyPreferred}
            onPreferredVocabChange={(vocab) =>
              updateVoice({ vocabularyPreferred: vocab })
            }
            bannedPatterns={state.voice.sentencePatternsBanned}
            onBannedPatternsChange={(patterns: SentencePattern[]) =>
              updateVoice({ sentencePatternsBanned: patterns })
            }
          />
        );
      case "pillars":
        return (
          <ContentPillars
            pillars={state.pillars}
            onPillarsChange={(pillars) => update({ pillars })}
          />
        );
      case "proof":
        return (
          <ProofCTAs voice={state.voice} onVoiceChange={updateVoice} />
        );
      case "b-paste":
        return (
          <PasteContent
            extractedContent={state.extractedContent}
            onExtractedContentChange={(v) => update({ extractedContent: v })}
            isExtracting={state.isExtracting}
            onAnalyse={handleAnalyse}
          />
        );
      case "b-review":
        return (
          <ReviewProfile voice={state.voice} onVoiceChange={updateVoice} />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[var(--white)] flex flex-col">
      {/* Progress bar */}
      <div className="sticky top-0 z-10 bg-[var(--white)] border-b border-[var(--border-light)]">
        <div className="max-w-2xl mx-auto px-6 py-4">
          <div className="flex gap-1.5 mb-2">
            {steps.map((_, i) => (
              <div
                key={i}
                className="h-1 flex-1 rounded-full transition-colors duration-300"
                style={{
                  backgroundColor:
                    i < state.currentStepIndex
                      ? "var(--rose)"
                      : i === state.currentStepIndex
                      ? "var(--navy)"
                      : "var(--white-dark)",
                }}
              />
            ))}
          </div>
          <span className="font-[family-name:var(--font-mono)] text-[11px] tracking-wider uppercase text-[var(--navy-hint)]">
            Step {state.currentStepIndex + 1} of {totalSteps}
          </span>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 max-w-2xl mx-auto w-full px-6 py-8 pb-32">
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-[var(--navy)] mb-1">
          {meta.title}
        </h2>
        <p className="text-[14px] text-[var(--navy-faint)] mb-8 leading-relaxed">
          {meta.subtitle}
        </p>

        {renderStep()}

        {saveError && (
          <div className="mt-4 p-3.5 rounded-xl bg-[var(--rose-light)] border border-[var(--rose)]/15 text-[13px] text-[var(--rose-deep)] leading-relaxed">
            {saveError}
          </div>
        )}
      </div>

      {/* Fixed bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-[var(--white)] border-t border-[var(--border-light)]">
        <div className="max-w-2xl mx-auto px-6 py-4 flex justify-between items-center">
          {state.currentStepIndex > 0 ? (
            <button
              type="button"
              onClick={goBack}
              className="px-5 py-2.5 rounded-xl border-[1.5px] border-[var(--border)] text-sm font-medium text-[var(--navy)] hover:border-[var(--navy-hint)] transition-colors"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {isLastStep ? (
            <button
              type="button"
              onClick={handleCreate}
              disabled={saving || !state.projectName.trim()}
              className="px-6 py-2.5 rounded-xl bg-[var(--sage)] text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? "Creating..." : "Create project"}
            </button>
          ) : currentStep === "b-paste" ? (
            // On paste step, the analyse button is inside the step. Show a skip option.
            <button
              type="button"
              onClick={goNext}
              className="px-5 py-2.5 rounded-xl bg-[var(--navy)] text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Skip
            </button>
          ) : (
            <button
              type="button"
              onClick={goNext}
              disabled={currentStep === "basics" && !state.projectName.trim()}
              className="px-5 py-2.5 rounded-xl bg-[var(--navy)] text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
