"use client";

import { LoadingLogo } from "@/components/ui/LoadingLogo";
import { WEBSITE_FETCH_MESSAGES } from "@/lib/loading-messages";

interface ProjectBasicsProps {
  projectName: string;
  onProjectNameChange: (value: string) => void;
  projectDescription: string;
  onProjectDescriptionChange: (value: string) => void;
  websiteUrl: string;
  onWebsiteUrlChange: (value: string) => void;
  brandColour: string;
  onBrandColourChange: (value: string) => void;
  isFetchingWebsite: boolean;
  websiteFetchError: string;
}

export function ProjectBasics({
  projectName,
  onProjectNameChange,
  projectDescription,
  onProjectDescriptionChange,
  websiteUrl,
  onWebsiteUrlChange,
  brandColour,
  onBrandColourChange,
  isFetchingWebsite,
  websiteFetchError,
}: ProjectBasicsProps) {
  return (
    <div>
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Project name
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          A short name for this brand or client project.
        </p>
        <input
          type="text"
          value={projectName}
          onChange={(e) => onProjectNameChange(e.target.value)}
          placeholder="e.g. My SaaS Brand"
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
        />
      </div>

      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Short description
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          One line about what this brand does or who it serves.
        </p>
        <input
          type="text"
          value={projectDescription}
          onChange={(e) => onProjectDescriptionChange(e.target.value)}
          placeholder="e.g. B2B content marketing for startups"
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
        />
      </div>

      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Website URL
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Optional. We&apos;ll read your homepage copy and pre-fill your voice profile.
        </p>
        <input
          type="url"
          value={websiteUrl}
          onChange={(e) => onWebsiteUrlChange(e.target.value)}
          placeholder="https://yourbrand.com"
          className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
        />
        {isFetchingWebsite && (
          <div className="mt-3">
            <LoadingLogo
              messages={WEBSITE_FETCH_MESSAGES}
              size={48}
              direction="row"
              intervalMs={2000}
            />
          </div>
        )}
        {websiteFetchError && !isFetchingWebsite && (
          <p className="mt-2 text-[13px] text-amber-600 dark:text-amber-400">
            {websiteFetchError}
          </p>
        )}
      </div>

      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Brand colour
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Used for project identification throughout the app.
        </p>
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={brandColour}
            onChange={(e) => onBrandColourChange(e.target.value)}
            className="h-11 w-14 cursor-pointer rounded-lg border-[1.5px] border-[var(--border)] bg-[var(--card-bg)] p-1"
          />
          <span className="font-[family-name:var(--font-mono)] text-sm text-[var(--navy-faint)]">
            {brandColour.toUpperCase()}
          </span>
        </div>
      </div>
    </div>
  );
}
