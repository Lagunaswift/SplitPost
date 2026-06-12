"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { v4 as uuid } from "uuid";
import { useAuth } from "@/lib/auth-context";
import { createProject } from "@/lib/db";
import { track, EVENTS } from "@/lib/analytics-events";
import { Voice, Pillar, PlatformConfig, Project, SentencePattern, VoiceSources, getDefaultVoice } from "@/lib/types";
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
import { PlatformSelect } from "@/components/onboarding/steps/PlatformSelect";
import { LoadingLogo } from "@/components/ui/LoadingLogo";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { ApiError, parseApiResponse } from "@/lib/api-error-client";
import { PROJECT_SAVING_MESSAGES } from "@/lib/loading-messages";

interface OnboardingState {
  selectedPath: "guided" | "extract";
  currentStepIndex: number;
  projectName: string;
  projectDescription: string;
  websiteUrl: string;
  brandColour: string;
  voice: Voice;
  voiceSources: VoiceSources;
  isFetchingWebsite: boolean;
  websiteFetchError: string;
  pillars: Pillar[];
  platforms: PlatformConfig[];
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
  "platforms",
  "proof",
] as const;

const PATH_B_STEPS = [
  "basics",
  "path-select",
  "b-paste",
  "b-review",
  "pillars",
  "platforms",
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
    subtitle: "Set tone, authority, formality, and person for your outputs.",
  },
  "a-language": {
    title: "Language rules",
    subtitle: "Contractions, emoji, hashtags, and formatting preferences.",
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
  platforms: {
    title: "Platforms",
    subtitle: "Choose where you publish content.",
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
  const { user, getIdToken } = useAuth();
  const router = useRouter();

  const [state, setState] = useState<OnboardingState>({
    selectedPath: "extract",
    currentStepIndex: 0,
    projectName: "",
    projectDescription: "",
    websiteUrl: "",
    brandColour: "#C47A8A",
    voice: getDefaultVoice(),
    voiceSources: {},
    isFetchingWebsite: false,
    websiteFetchError: "",
    pillars: [],
    platforms: [],
    extractedContent: "",
    isExtracting: false,
    customAuthorityModel: "",
  });

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<ApiError | null>(null);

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

  const handleWebsiteFetch = async (url: string) => {
    if (!url || !user) return;
    update({ isFetchingWebsite: true, websiteFetchError: "" });

    try {
      const token = await getIdToken();
      const res = await fetch("/api/fetch-website-voice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ url }),
      });

      const [data, err] = await parseApiResponse<{ voice: Partial<Voice>; voiceSources: VoiceSources }>(res);

      if (err) {
        update({
          isFetchingWebsite: false,
          websiteFetchError: err.error,
        });
        return;
      }

      if (data.voice) {
        setState((prev) => ({
          ...prev,
          voice: { ...prev.voice, ...data.voice },
          voiceSources: { ...prev.voiceSources, ...data.voiceSources },
          isFetchingWebsite: false,
          websiteFetchError: "",
        }));
      }
    } catch {
      update({
        isFetchingWebsite: false,
        websiteFetchError: "Could not reach that URL. You can continue without it.",
      });
    }
  };

  const goNext = () => {
    if (!isLastStep) {
      if (currentStep === "basics" && state.websiteUrl.trim()) {
        handleWebsiteFetch(state.websiteUrl.trim());
      }
      // Clean generatingStructure flag before advancing
      if (currentStep === "pillars") {
        update({
          pillars: state.pillars.map(({ generatingStructure: _, ...p }) => p),
          currentStepIndex: state.currentStepIndex + 1,
        });
        return;
      }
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
      const token = await getIdToken();
      const res = await fetch("/api/extract-voice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ content: state.extractedContent }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.voice) {
          setState((prev) => ({
            ...prev,
            voice: { ...prev.voice, ...data.voice },
            voiceSources: { ...prev.voiceSources, ...(data.voiceSources ?? {}) },
          }));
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
    if (!user || saving) return;
    setSaving(true);
    setSaveError(null);

    const finalVoice: Voice = {
      ...state.voice,
      authorityModel:
        state.customAuthorityModel || state.voice.authorityModel,
    };

    const cleanedPillars = state.pillars.map(({ generatingStructure: _, ...pillar }) => pillar);

    const project: Project = {
      id: uuid(),
      userId: user.id,
      workspaceId: user.defaultWorkspaceId ?? "",
      name: state.projectName,
      description: state.projectDescription,
      websiteUrl: state.websiteUrl,
      color: state.brandColour,
      createdAt: new Date().toISOString(),
      voice: finalVoice,
      voiceSources: state.voiceSources,
      pillars: cleanedPillars,
      platforms: state.platforms,
    };

    const error = await createProject(project);
    if (error) {
      setSaveError({ error, code: "UNKNOWN" });
      setSaving(false);
      return;
    }
    track(EVENTS.ONBOARDING_COMPLETED, {
      platformCount: state.platforms.length,
      pillarCount: cleanedPillars.length,
    });
    try {
      localStorage.setItem("splitpost-tour-ready", "true");
    } catch {}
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
            isFetchingWebsite={state.isFetchingWebsite}
            websiteFetchError={state.websiteFetchError}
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
            projectName={state.projectName}
            projectDescription={state.projectDescription}
            voiceTone={state.voice.toneDescription}
            getToken={async () => {
              try { return (await getIdToken()) ?? undefined; }
              catch { return undefined; }
            }}
          />
        );
      case "platforms":
        return (
          <PlatformSelect
            platforms={state.platforms}
            onPlatformsChange={(platforms) => update({ platforms })}
            plan={user?.plan}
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
          <ReviewProfile
            voice={state.voice}
            onVoiceChange={updateVoice}
            voiceSources={state.voiceSources}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--white)] flex flex-col">
      {/* Progress bar */}
      <div className="sticky top-0 z-10 bg-[var(--white)] border-b border-[var(--border-light)]">
        <div className="max-w-2xl mx-auto px-6 py-4">
          <div
            className="flex gap-1.5 mb-2"
            role="progressbar"
            aria-valuenow={state.currentStepIndex + 1}
            aria-valuemin={1}
            aria-valuemax={totalSteps}
            aria-label={`Step ${state.currentStepIndex + 1} of ${totalSteps}: ${meta.title}`}
          >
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
          <span className="font-mono text-overline tracking-wider uppercase text-[var(--navy-hint)]">
            Step {state.currentStepIndex + 1} of {totalSteps}
          </span>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 max-w-2xl mx-auto w-full px-6 py-8 pb-32" aria-live="polite">
        <h2 className="font-display text-h3 text-[var(--navy)] mb-1">
          {meta.title}
        </h2>
        <p className="text-body-sm text-[var(--navy-faint)] mb-8 leading-relaxed">
          {meta.subtitle}
        </p>

        {renderStep()}

        {saveError && (
          <ErrorBanner
            error={saveError}
            route="/api/projects"
            onDismiss={() => setSaveError(null)}
            className="mt-4"
          />
        )}
      </div>

      {/* Fixed bottom nav */}
      <div className="fixed bottom-0 left-0 right-0 bg-[var(--white)] border-t border-[var(--border-light)]">
        <div className="max-w-2xl mx-auto px-6 py-4 flex justify-between items-center">
          {state.currentStepIndex > 0 ? (
            <button
              type="button"
              onClick={goBack}
              className="px-5 py-2.5 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm font-medium text-[var(--navy)] hover:border-[var(--navy-hint)] transition-colors"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {isLastStep ? (
            saving ? (
              <LoadingLogo messages={PROJECT_SAVING_MESSAGES} size={36} direction="row" />
            ) : (
              <button
                type="button"
                onClick={handleCreate}
                disabled={!state.projectName.trim() || saving}
                className="px-6 py-2.5 rounded-xl bg-[var(--sage)] text-white text-h6 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? "Creating..." : "Create project"}
              </button>
            )
          ) : currentStep === "b-paste" ? (
            // On paste step, the analyse button is inside the step. Show a skip option.
            <button
              type="button"
              onClick={goNext}
              className="px-5 py-2.5 rounded-xl bg-[var(--navy)] text-white text-body-sm font-medium hover:opacity-90 transition-opacity"
            >
              Skip
            </button>
          ) : (
            <button
              type="button"
              onClick={goNext}
              disabled={currentStep === "basics" && !state.projectName.trim()}
              className="px-5 py-2.5 rounded-xl bg-[var(--navy)] text-white text-body-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
