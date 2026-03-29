"use client";

import { PlatformConfig, PLATFORM_GROUPS, PLAN_LIMITS } from "@/lib/types";

interface PlatformSelectProps {
  platforms: PlatformConfig[];
  onPlatformsChange: (platforms: PlatformConfig[]) => void;
  plan?: "free" | "pro" | "agency";
}

export function PlatformSelect({ platforms, onPlatformsChange, plan = "free" }: PlatformSelectProps) {
  const limit = PLAN_LIMITS[plan].platforms;

  const toggle = (groupKey: string) => {
    const exists = platforms.find((p) => p.platformId === groupKey);
    if (exists) {
      onPlatformsChange(platforms.filter((p) => p.platformId !== groupKey));
    } else if (platforms.length < limit) {
      onPlatformsChange([...platforms, { platformId: groupKey, isPrimary: platforms.length === 0, voiceNotes: "" }]);
    }
  };

  const setPrimary = (groupKey: string) => {
    onPlatformsChange(
      platforms.map((p) => ({ ...p, isPrimary: p.platformId === groupKey })),
    );
  };

  const selected = new Set(platforms.map((p) => p.platformId));
  const atLimit = platforms.length >= limit;

  return (
    <div>
      <div className="mb-7">
        <label className="text-sm font-medium mb-1.5 block text-[var(--navy)]">
          Where do you post?
        </label>
        <p className="text-[13px] text-[var(--navy-faint)] mb-2.5 leading-relaxed">
          Select the platforms you want to generate content for. The first one you pick becomes your primary platform.
        </p>
        <div className="flex gap-2 flex-wrap">
          {PLATFORM_GROUPS.map((group) => {
            const active = selected.has(group.key);
            const disabled = !active && atLimit;
            return (
              <button
                key={group.key}
                type="button"
                onClick={() => !disabled && toggle(group.key)}
                className={`px-3.5 py-1.5 rounded-full text-[13px] cursor-pointer transition-all duration-150 select-none border-[1.5px] ${
                  active
                    ? "bg-[var(--sage-light)] text-[var(--sage-dark)] border-[var(--sage)]"
                    : disabled
                    ? "bg-[var(--card-bg)] text-[var(--navy-hint)] border-[var(--border)] opacity-50 cursor-not-allowed"
                    : "bg-[var(--card-bg)] text-[var(--navy-faint)] border-[var(--border)] hover:border-[var(--navy-hint)]"
                }`}
              >
                {group.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Counter */}
      <div className="mb-5">
        <span
          className={`text-[13px] font-medium ${
            platforms.length >= 1
              ? "text-[var(--sage-dark)]"
              : "text-[var(--navy-faint)]"
          }`}
        >
          {platforms.length} platform{platforms.length !== 1 ? "s" : ""} selected
        </span>
        {atLimit && plan === "free" && (
          <p className="text-[12px] text-[var(--rose-deep)] mt-1 leading-relaxed">
            Free plan supports up to {limit} platforms. Upgrade for more.
          </p>
        )}
      </div>

      {/* Selected platforms with primary indicator */}
      {platforms.length > 1 && (
        <div className="space-y-2">
          <p className="text-[13px] text-[var(--navy-faint)] mb-1">
            Tap to set your primary platform (voice will be optimised for it):
          </p>
          {platforms.map((p) => {
            const group = PLATFORM_GROUPS.find((g) => g.key === p.platformId);
            return (
              <button
                key={p.platformId}
                type="button"
                onClick={() => setPrimary(p.platformId)}
                className={`flex items-center gap-2 w-full px-4 py-3 rounded-xl border-[1.5px] text-left text-sm transition-all ${
                  p.isPrimary
                    ? "border-[var(--sage)] bg-[var(--sage-light)]"
                    : "border-[var(--border)] bg-[var(--card-bg)] hover:border-[var(--navy-hint)]"
                }`}
              >
                <span className="text-[var(--navy)] font-medium">
                  {group?.label ?? p.platformId}
                </span>
                {p.isPrimary && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--sage)] text-white font-medium">
                    primary
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
