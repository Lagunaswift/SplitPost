"use client";

import { CarouselBranding } from "@/lib/types";
import { SingleSelectRow } from "@/components/ui/SingleSelectRow";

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
      {/* Colors */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="text-sm font-medium mb-1 block">Primary</label>
          <p className="text-[11px] text-[var(--navy-hint)] mb-1.5">Cover, CTA & dark slides</p>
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
          <p className="text-[11px] text-[var(--navy-hint)] mb-1.5">Alternating slide backgrounds</p>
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
          <p className="text-[11px] text-[var(--navy-hint)] mb-1.5">Highlights, buttons & text</p>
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
            <img
              src={branding.avatarUrl}
              alt="Avatar preview"
              className="w-12 h-12 rounded-full object-cover border border-[var(--border)]"
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
            />
            <span className="text-xs text-[var(--navy-hint)]">Preview</span>
          </div>
        )}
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
    </div>
  );
}
