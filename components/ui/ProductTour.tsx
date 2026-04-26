"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { driver, type DriveStep, type Driver } from "driver.js";
import "driver.js/dist/driver.css";

type TourStep = DriveStep & { audio?: string };

const DASHBOARD_STEPS: TourStep[] = [
  {
    element: '[data-tour="logo"]',
    popover: {
      title: "Welcome to SplitPost",
      description:
        "This is your content command centre. Click the logo anytime to return to your projects dashboard.",
      side: "bottom",
      align: "start",
    },
    audio: "/tour/dashboard/0.wav",
  },
  {
    element: '[data-tour="plan-badge"]',
    popover: {
      title: "Your Plan",
      description:
        "This badge shows your current plan. Free users can try Pro for 7 days — no card required.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/dashboard/1.wav",
  },
  {
    element: '[data-tour="usage-counter"]',
    popover: {
      title: "Generation Counter",
      description:
        "Track how many generations you've used this period. The counter turns amber at 80% and red when you hit your limit.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/dashboard/2.wav",
  },
  {
    element: '[data-tour="roadmap-link"]',
    popover: {
      title: "Roadmap",
      description:
        "See what's coming next and vote on features you want. Your votes directly shape what we build.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/dashboard/3.wav",
  },
  {
    element: '[data-tour="settings-link"]',
    popover: {
      title: "Settings",
      description:
        "Manage your account, billing, data exports, and more from here.",
      side: "bottom",
      align: "end",
    },
    audio: "/tour/dashboard/4.wav",
  },
  {
    element: '[data-tour="action-buttons"]',
    popover: {
      title: "Quick Actions",
      description:
        "Create new projects, upgrade your plan, or access the trash from these buttons.",
      side: "bottom",
      align: "end",
    },
    audio: "/tour/dashboard/5.wav",
  },
  {
    element: '[data-tour="projects-grid"]',
    popover: {
      title: "Your Projects",
      description:
        "Each card is a project with its own voice profile, platforms, and content pillars. Click any card to start generating content. Hover to duplicate or delete.",
      side: "top",
      align: "center",
    },
    audio: "/tour/dashboard/6.wav",
  },
  {
    element: '[data-tour="usage-widget"]',
    popover: {
      title: "Usage Overview",
      description:
        "A detailed breakdown of your generation usage, including which platforms you use most.",
      side: "top",
      align: "start",
    },
    audio: "/tour/dashboard/7.wav",
  },
  {
    element: '[data-tour="activity-feed"]',
    popover: {
      title: "Recent Activity",
      description:
        "Your latest generations appear here. Click any entry to jump straight to that project's history and review or re-use your outputs.",
      side: "top",
      align: "center",
    },
    audio: "/tour/dashboard/8.wav",
  },
];

const PROJECT_STEPS: TourStep[] = [
  {
    element: '[data-tour="project-nav"]',
    popover: {
      title: "Project Navigation",
      description:
        "Jump between your project's key sections: History for past generations, Articles for your saved content library, and Edit Voice to fine-tune your voice profile.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/project/0.wav",
  },
  {
    element: '[data-tour="mode-toggle"]',
    popover: {
      title: "Generation Modes",
      description:
        "Switch between Social Post, Blog Post, and Paid Ads. Each mode has its own inputs and costs a different number of generation credits.",
      side: "bottom",
      align: "start",
    },
    audio: "/tour/project/1.wav",
  },
  {
    element: '[data-tour="pillar-select"]',
    popover: {
      title: "Content Pillar",
      description:
        "Select a content pillar to guide the tone and theme of your generation. Pillars are defined in your voice profile and keep your content consistent.",
      side: "right",
      align: "start",
    },
    audio: "/tour/project/2.wav",
  },
  {
    element: '[data-tour="master-content"]',
    popover: {
      title: "Master Content",
      description:
        "Paste your blog post, article, or notes here. SplitPost will repurpose this into platform-native posts while enforcing your voice rules. More detail gives better results.",
      side: "right",
      align: "start",
    },
    audio: "/tour/project/3.wav",
  },
  {
    element: '[data-tour="ad-inputs"]',
    popover: {
      title: "Paid Ads Mode",
      description:
        "Choose your ad platforms, select the awareness phase, and describe what you're advertising. SplitPost generates platform-compliant ad copy in your brand voice.",
      side: "right",
      align: "start",
    },
    audio: "/tour/project/4.wav",
  },
  {
    element: '[data-tour="blog-inputs"]',
    popover: {
      title: "Blog Post Mode",
      description:
        "Enter a topic and optional keyword. SplitPost generates a free outline first, then a full draft in your voice — complete with SEO metadata and FAQ schema.",
      side: "right",
      align: "start",
    },
    audio: "/tour/project/5.wav",
  },
  {
    element: '[data-tour="results-area"]',
    popover: {
      title: "Results",
      description:
        "Your generated content appears here. Each platform gets its own card with copy-to-clipboard, voice check scores, and carousel previews when available.",
      side: "left",
      align: "start",
    },
    audio: "/tour/project/6.wav",
  },
  {
    element: '[data-tour="history-link"]',
    popover: {
      title: "Generation History",
      description:
        "Every generation is saved automatically. Visit History to review, star, or re-use any past output.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/project/7.wav",
  },
  {
    element: '[data-tour="voice-link"]',
    popover: {
      title: "Edit Voice Profile",
      description:
        "Fine-tune your voice rules, banned phrases, vocabulary patterns, and carousel branding. Every generation is validated against these rules.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/project/8.wav",
  },
];

const HISTORY_STEPS: TourStep[] = [
  {
    element: '[data-tour="history-filters"]',
    popover: {
      title: "Quick Filters",
      description:
        "Filter by starred outputs to surface your best content instantly.",
      side: "bottom",
      align: "start",
    },
    audio: "/tour/history/0.wav",
  },
  {
    element: '[data-tour="history-list"]',
    popover: {
      title: "Generation List",
      description:
        "Every generation is saved here with its date, pillar, and platforms. Click any entry to expand it and see the full output.",
      side: "top",
      align: "center",
    },
    audio: "/tour/history/1.wav",
  },
  {
    element: '[data-tour="history-actions"]',
    popover: {
      title: "Save & Reuse",
      description:
        "Star your favourites, or hit 'Reuse as master' to send the content straight back to the generation form as new input.",
      side: "bottom",
      align: "start",
    },
    audio: "/tour/history/2.wav",
  },
];

const VOICE_STEPS: TourStep[] = [
  {
    element: '[data-tour="voice-identity"]',
    popover: {
      title: "Voice Identity",
      description:
        "Set your authority model, tone, formality, and person. This is the foundation — every generation and voice check starts here.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/voice/0.wav",
  },
  {
    element: '[data-tour="voice-language"]',
    popover: {
      title: "Language Rules",
      description:
        "Control contractions, emoji, exclamation marks, hashtags, and bold emphasis. These rules are enforced during the validation pass.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/voice/1.wav",
  },
  {
    element: '[data-tour="voice-banned"]',
    popover: {
      title: "Banned Phrases",
      description:
        "Toggle preset AI filler phrases or add your own. Any banned phrase found in a generation triggers a rewrite during voice validation.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/voice/2.wav",
  },
  {
    element: '[data-tour="voice-vocab"]',
    popover: {
      title: "Vocabulary & Patterns",
      description:
        "Define preferred terms and sentence patterns to avoid. Patterns include bad and good examples so the validator knows exactly what to fix.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/voice/3.wav",
  },
  {
    element: '[data-tour="voice-pillars"]',
    popover: {
      title: "Content Pillars",
      description:
        "Add, edit, or remove content pillars. Each pillar gets a structural template that guides how posts are organised. Use presets or create your own.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/voice/4.wav",
  },
  {
    element: '[data-tour="voice-proof"]',
    popover: {
      title: "Proof & CTAs",
      description:
        "Define how you demonstrate credibility and how your posts typically end. These shape the proof points and calls-to-action in every generation.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/voice/5.wav",
  },
  {
    element: '[data-tour="voice-carousel"]',
    popover: {
      title: "Carousel Branding",
      description:
        "Customise your carousel slide colours, fonts, and layout. These settings are used when rendering carousel images for LinkedIn and Instagram.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/voice/6.wav",
  },
];

const ARTICLES_STEPS: TourStep[] = [
  {
    element: '[data-tour="articles-header"]',
    popover: {
      title: "Article Library",
      description:
        "Save your blog posts, newsletters, and long-form content here. Click 'Add Article' to paste in new content.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/articles/0.wav",
  },
  {
    element: '[data-tour="articles-form"]',
    popover: {
      title: "Add an Article",
      description:
        "Paste your content and optionally add a title. SplitPost auto-detects the title if you leave it blank.",
      side: "bottom",
      align: "center",
    },
    audio: "/tour/articles/1.wav",
  },
  {
    element: '[data-tour="articles-list"]',
    popover: {
      title: "Your Saved Articles",
      description:
        "Each article shows word count, reading time, and how many times you've used it. Hit 'Generate' to send it straight to the generation form as master content.",
      side: "top",
      align: "center",
    },
    audio: "/tour/articles/2.wav",
  },
];

function getPageSteps(): TourStep[] {
  const path = window.location.pathname;

  if (/\/dashboard\/projects\/[^/]+\/history/.test(path)) {
    return HISTORY_STEPS;
  }

  if (/\/dashboard\/projects\/[^/]+\/voice/.test(path)) {
    return VOICE_STEPS;
  }

  if (/\/dashboard\/projects\/[^/]+\/articles/.test(path)) {
    return ARTICLES_STEPS;
  }

  if (/\/dashboard\/projects\/[^/]+$/.test(path)) {
    return PROJECT_STEPS;
  }

  if (path === "/dashboard" || path === "/dashboard/") {
    return DASHBOARD_STEPS;
  }

  return DASHBOARD_STEPS;
}

const STORAGE_KEY = "splitpost-tour-completed";
const READY_KEY = "splitpost-tour-ready";
const AUDIO_MUTED_KEY = "splitpost-tour-audio-muted";

function readInitialMuted(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = localStorage.getItem(AUDIO_MUTED_KEY);
    if (stored === "false") return false;
    return true;
  } catch {
    return true;
  }
}

function playStepAudio(
  audioSrc: string | undefined,
  audioRef: React.MutableRefObject<HTMLAudioElement | null>,
  muted: boolean,
) {
  if (audioRef.current) {
    audioRef.current.pause();
    audioRef.current = null;
  }
  if (muted || !audioSrc) return;

  const audio = new Audio(audioSrc);
  audio.volume = 0.8;
  audio.play().catch(() => {});
  audioRef.current = audio;
}

function createDriver(
  steps: TourStep[],
  audioRef: React.MutableRefObject<HTMLAudioElement | null>,
  mutedRef: React.MutableRefObject<boolean>,
  onDestroy?: () => void,
): Driver {
  const visibleSteps = steps.filter(
    (step) => !step.element || document.querySelector(step.element as string),
  );

  return driver({
    showProgress: true,
    animate: true,
    smoothScroll: true,
    stagePadding: 8,
    stageRadius: 12,
    popoverClass: "splitpost-tour-popover",
    nextBtnText: "Next →",
    prevBtnText: "← Back",
    doneBtnText: "Got it!",
    steps: visibleSteps,
    onHighlightStarted: (_el, step) => {
      const tourStep = visibleSteps.find(
        (s) => s.element === step.element,
      ) as TourStep | undefined;
      playStepAudio(tourStep?.audio, audioRef, mutedRef.current);
    },
    onDestroyed: () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      onDestroy?.();
    },
  });
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  if (muted) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <line x1="23" y1="9" x2="17" y2="15" />
        <line x1="17" y1="9" x2="23" y2="15" />
      </svg>
    );
  }
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

function TourMuteButton({
  isMuted,
  onToggle,
}: {
  isMuted: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      aria-label={isMuted ? "Unmute tour audio" : "Mute tour audio"}
      title={isMuted ? "Unmute tour audio" : "Mute tour audio"}
      className="fixed bottom-6 left-6 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--card-bg)] border border-[var(--border)] shadow-lg text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
      style={{ zIndex: 1000000001 }}
    >
      <SpeakerIcon muted={isMuted} />
    </button>
  );
}

function useTourController() {
  const driverRef = useRef<Driver | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(() => readInitialMuted());
  const mutedRef = useRef<boolean>(isMuted);
  const [isActive, setIsActive] = useState(false);

  const startTour = useCallback((onComplete?: () => void) => {
    setIsActive(true);
    const d = createDriver(getPageSteps(), audioRef, mutedRef, () => {
      setIsActive(false);
      onComplete?.();
    });
    driverRef.current = d;
    d.drive();
  }, []);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setIsMuted(next);
    try {
      localStorage.setItem(AUDIO_MUTED_KEY, next ? "true" : "false");
    } catch {}
    if (next && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
  }, []);

  return { startTour, toggleMute, isMuted, isActive };
}

export function ProductTour() {
  const [showPrompt, setShowPrompt] = useState(false);
  const { startTour, toggleMute, isMuted, isActive } = useTourController();

  useEffect(() => {
    if (window.location.pathname.startsWith("/dashboard/projects/new")) return;

    let ready = false;
    let completed: string | null = null;
    try {
      ready = localStorage.getItem(READY_KEY) === "true";
      completed = localStorage.getItem(STORAGE_KEY);
    } catch {}

    if (ready && !completed) {
      const timer = setTimeout(() => setShowPrompt(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleStart = useCallback(() => {
    setShowPrompt(false);
    startTour(() => {
      try {
        localStorage.setItem(STORAGE_KEY, "true");
      } catch {}
    });
  }, [startTour]);

  const dismiss = useCallback(() => {
    setShowPrompt(false);
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {}
  }, []);

  return (
    <>
      {isActive && <TourMuteButton isMuted={isMuted} onToggle={toggleMute} />}
      {showPrompt && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 fade-in duration-500">
          <div className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-5 shadow-xl max-w-sm">
            <h3 className="text-h6 text-[var(--navy)]">
              New here? Take a quick tour
            </h3>
            <p className="mt-1.5 text-sm text-[var(--navy-faint)]">
              A 30-second walkthrough of your dashboard and its key features.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                onClick={handleStart}
                className="rounded-3xl bg-[var(--rose)] px-5 py-2 text-sm font-medium text-white hover:shadow-md transition-shadow"
              >
                Start Tour
              </button>
              <button
                onClick={dismiss}
                className="rounded-3xl border border-[var(--border)] px-4 py-2 text-sm text-[var(--navy-faint)] hover:bg-[var(--white-deep)] transition-colors"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function TourTriggerButton() {
  const { startTour, toggleMute, isMuted, isActive } = useTourController();

  return (
    <>
      {isActive && <TourMuteButton isMuted={isMuted} onToggle={toggleMute} />}
      <button
        onClick={() => startTour()}
        className="text-sm text-[var(--navy-hint)] hover:text-[var(--navy)] transition-colors"
        title="Take a tour"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      </button>
    </>
  );
}
