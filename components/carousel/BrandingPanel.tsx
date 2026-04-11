"use client";

import { CarouselBranding } from "@/lib/types";
import { SingleSelectRow } from "@/components/ui/SingleSelectRow";

// ── WCAG Contrast ───────────────────────────────────────────────────────

function luminance(hex: string): number {
  const rgb = hex.replace("#", "").match(/.{2}/g)!.map((c) => {
    const v = parseInt(c, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = luminance(hex1);
  const l2 = luminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function ContrastBadge({ fg, bg, label, tooltip }: { fg: string; bg: string; label: string; tooltip: string }) {
  const ratio = contrastRatio(fg, bg);
  const pass = ratio >= 4.5;
  return (
    <div className="flex items-center gap-1.5 mt-1 group relative cursor-help">
      <span className={`text-overline font-mono px-1.5 py-0.5 rounded ${
        pass ? "bg-success-subtle text-success" : "bg-error-subtle text-error"
      }`}>
        {ratio.toFixed(1)}:1
      </span>
      <span className="text-overline text-[var(--navy-hint)]">{label}</span>
      <div className="absolute bottom-full left-0 mb-1.5 hidden group-hover:block w-56 px-2.5 py-1.5 rounded-lg bg-[var(--navy)] text-overline text-white leading-relaxed shadow-lg z-10">
        {tooltip}
        {!pass && " Aim for 4.5:1 or higher."}
      </div>
    </div>
  );
}

const FONT_OPTIONS = [
  "Inter",
  "Plus Jakarta Sans",
  "DM Sans",
  "Outfit",
  "Space Grotesk",
  "Montserrat",
  "Poppins",
  "Playfair Display",
  "Lora",
];

interface BrandingPanelProps {
  branding: CarouselBranding;
  onChange: (branding: CarouselBranding) => void;
}

export function BrandingPanel({ branding, onChange }: BrandingPanelProps) {
  const update = (partial: Partial<CarouselBranding>) =>
    onChange({ ...branding, ...partial });

  return (
    <div className="space-y-5">
      {/* Contrast ratios */}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <ContrastBadge fg="#FFFFFF" bg={branding.primaryColor} label="White on brand bg" tooltip="Checks if white text is readable on your primary colour. This affects cover, CTA, and dark content slides." />
        <ContrastBadge fg={branding.darkText} bg={branding.secondaryColor} label="Text on alternate bg" tooltip="Checks if your dark text is readable on the alternate slide background. This affects the light content slides." />
      </div>

      {/* Colors */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="text-sm font-medium mb-1 block">Primary</label>
          <p className="text-overline text-[var(--navy-hint)] mb-1.5">Cover, CTA & dark slides</p>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={branding.primaryColor}
              onChange={(e) => update({ primaryColor: e.target.value })}
              className="w-9 h-9 rounded-lg border border-[var(--border)] cursor-pointer"
            />
            <input
              type="text"
              value={branding.primaryColor}
              onChange={(e) => update({ primaryColor: e.target.value })}
              className="flex-1 px-2.5 py-1.5 rounded-xl border-[1.5px] border-[var(--border)] text-xs text-[var(--navy)] bg-[var(--card-bg)] font-mono focus:border-[var(--rose)] focus:outline-none"
              maxLength={7}
            />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Alternate</label>
          <p className="text-overline text-[var(--navy-hint)] mb-1.5">Alternating slide backgrounds</p>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={branding.secondaryColor}
              onChange={(e) => update({ secondaryColor: e.target.value })}
              className="w-9 h-9 rounded-lg border border-[var(--border)] cursor-pointer"
            />
            <input
              type="text"
              value={branding.secondaryColor}
              onChange={(e) => update({ secondaryColor: e.target.value })}
              className="flex-1 px-2.5 py-1.5 rounded-xl border-[1.5px] border-[var(--border)] text-xs text-[var(--navy)] bg-[var(--card-bg)] font-mono focus:border-[var(--rose)] focus:outline-none"
              maxLength={7}
            />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Accent</label>
          <p className="text-overline text-[var(--navy-hint)] mb-1.5">Highlights, buttons & text</p>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={branding.accentColor || branding.primaryColor}
              onChange={(e) => update({ accentColor: e.target.value })}
              className="w-9 h-9 rounded-lg border border-[var(--border)] cursor-pointer"
            />
            <input
              type="text"
              value={branding.accentColor || branding.primaryColor}
              onChange={(e) => update({ accentColor: e.target.value })}
              className="flex-1 px-2.5 py-1.5 rounded-xl border-[1.5px] border-[var(--border)] text-xs text-[var(--navy)] bg-[var(--card-bg)] font-mono focus:border-[var(--rose)] focus:outline-none"
              maxLength={7}
            />
          </div>
        </div>
      </div>

      {/* Typography */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Font</label>
        <select
          value={branding.headingFont}
          onChange={(e) => update({ headingFont: e.target.value, bodyFont: e.target.value })}
          className="w-full px-4 py-2.5 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none"
        >
          {FONT_OPTIONS.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>

      {/* Author info */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium mb-1.5 block">Author name</label>
          <input
            type="text"
            value={branding.authorName}
            onChange={(e) => update({ authorName: e.target.value })}
            placeholder="Your Name"
            className="w-full px-4 py-2.5 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
          />
        </div>
        <div>
          <label className="text-sm font-medium mb-1.5 block">Handle</label>
          <input
            type="text"
            value={branding.authorHandle}
            onChange={(e) => update({ authorHandle: e.target.value })}
            placeholder="@yourhandle"
            className="w-full px-4 py-2.5 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
          />
        </div>
      </div>

      {/* Avatar URL */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Avatar URL</label>
        <input
          type="text"
          value={branding.avatarUrl}
          onChange={(e) => update({ avatarUrl: e.target.value })}
          placeholder="https://example.com/avatar.jpg"
          className="w-full px-4 py-2.5 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
        />
        {branding.avatarUrl && (
          <div className="mt-2 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={branding.avatarUrl}
              alt="Avatar preview"
              className="w-12 h-12 rounded-full object-cover border border-[var(--border)]"
              onLoad={(e) => { (e.target as HTMLImageElement).dataset.loaded = "true"; (e.target as HTMLImageElement).nextElementSibling?.classList.add("hidden"); }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; (e.target as HTMLImageElement).nextElementSibling?.classList.remove("hidden"); }}
              referrerPolicy="no-referrer"
            />
            <span className="text-xs text-error hidden">Image failed to load — check the URL is a direct image link</span>
          </div>
        )}
      </div>

      {/* Template selector */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Template</label>
        <SingleSelectRow
          options={["Modern", "Bold"]}
          selected={branding.templateId === "bold" ? "Bold" : "Modern"}
          onChange={(v) => update({ templateId: v.toLowerCase() as "modern" | "bold" })}
        />
        <p className="text-xs text-[var(--navy-hint)] mt-1.5 leading-relaxed">
          Modern: clean hierarchy, alternating light and brand backgrounds, generous white space.
          Bold: full-bleed brand colour, large flush-left typography, billboard style.
        </p>
      </div>

      {/* Slide ratio */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Slide ratio</label>
        <SingleSelectRow
          options={["4:5", "1:1"]}
          selected={branding.slideRatio}
          onChange={(v) => update({ slideRatio: v as "1:1" | "4:5" })}
        />
      </div>

      {/* CTA defaults */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium mb-1.5 block">Default CTA button</label>
          <input
            type="text"
            value={branding.ctaLabel}
            onChange={(e) => update({ ctaLabel: e.target.value })}
            placeholder="Follow for More"
            className="w-full px-4 py-2.5 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
          />
        </div>
        <div>
          <label className="text-sm font-medium mb-1.5 block">Default CTA subtitle</label>
          <input
            type="text"
            value={branding.ctaSubtitle}
            onChange={(e) => update({ ctaSubtitle: e.target.value })}
            placeholder="Stay Connected"
            className="w-full px-4 py-2.5 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
          />
        </div>
      </div>

      {/* Comment-trigger CTA toggle */}
      <div>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={branding.useCommentTrigger ?? false}
            onChange={(e) => update({ useCommentTrigger: e.target.checked })}
            className="mt-1"
          />
          <div>
            <div className="text-sm font-medium text-[var(--navy)]">
              Use comment-trigger CTA (Instagram only)
            </div>
            <div className="text-xs text-[var(--navy-hint)] mt-0.5 leading-relaxed">
              Generates &ldquo;Comment KEYWORD below&rdquo; CTAs for Instagram DM automation.
              Only enable if you have ManyChat or similar set up. LinkedIn carousels
              always use voice-driven CTAs regardless of this setting.
            </div>
          </div>
        </label>
      </div>
    </div>
  );
}
