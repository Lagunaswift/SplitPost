"use client";

import { AD_PLATFORMS } from "@/lib/ad-platforms";

interface AdPlatformSelectorProps {
  selected: string[];
  onChange: (selected: string[]) => void;
  allowedPlatforms: readonly string[];
  maxVariants?: number;
}

const PLATFORM_ICONS: Record<string, string> = {
  meta: "M",
  google: "G",
  youtube: "Y",
  tiktok: "T",
  reddit: "R",
};

export function AdPlatformSelector({ selected, onChange, allowedPlatforms, maxVariants }: AdPlatformSelectorProps) {
  const isAtCap = maxVariants !== undefined && selected.length >= maxVariants;

  function toggle(id: string) {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      if (isAtCap) return;
      onChange([...selected, id]);
    }
  }

  return (
    <div>
      <label className="block text-body-sm font-medium text-[var(--navy)] mb-2">Ad Platforms</label>
      <div className="grid grid-cols-2 gap-2">
        {AD_PLATFORMS.map((platform) => {
          const isSelected = selected.includes(platform.id);
          const isLocked = !allowedPlatforms.includes(platform.id);
          const isDisabledByCap = !isSelected && isAtCap;
          const isDisabled = isLocked || isDisabledByCap;
          return (
            <button
              key={platform.id}
              type="button"
              onClick={() => !isDisabled && toggle(platform.id)}
              disabled={isDisabled}
              className={`text-left px-3 py-2.5 rounded-xl border transition-all ${
                isLocked || isDisabledByCap
                  ? "border-[var(--border)] bg-[var(--white-deep)] opacity-60 cursor-not-allowed"
                  : isSelected
                    ? "border-[var(--rose)] bg-[var(--rose-light)]"
                    : "border-[var(--border)] bg-[var(--card-bg)] hover:border-[var(--navy-faint)]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`w-5 h-5 rounded-md flex items-center justify-center text-overline font-bold ${
                  isLocked
                    ? "bg-[var(--white-dark)] text-[var(--navy-hint)]"
                    : isSelected
                      ? "bg-[var(--rose)] text-white"
                      : "bg-[var(--white-deep)] text-[var(--navy-hint)]"
                }`}>
                  {PLATFORM_ICONS[platform.icon] || platform.icon.charAt(0).toUpperCase()}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-caption font-semibold ${isLocked ? "text-[var(--navy-hint)]" : "text-[var(--navy)]"}`}>
                      {platform.label}
                    </span>
                    {isLocked && (
                      <span className="rounded bg-[var(--rose-light)] px-1 text-[9px] font-semibold text-[var(--rose-deep)]">
                        AGENCY
                      </span>
                    )}
                  </div>
                  <p className="text-overline text-[var(--navy-hint)]">{platform.description}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      {isAtCap && maxVariants !== undefined && (
        <p className="mt-1.5 text-overline text-[var(--navy-hint)]">
          Up to {maxVariants} ad platforms per generation on your plan
        </p>
      )}
    </div>
  );
}
