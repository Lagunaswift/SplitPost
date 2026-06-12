"use client";

import { useState, useRef, useEffect } from "react";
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
    <button type="button" className="flex items-center gap-1.5 mt-1 group relative cursor-help" aria-label={`${label}: ${ratio.toFixed(1)} to 1 contrast ratio`}>
      <span className={`text-overline font-mono px-1.5 py-0.5 rounded ${
        pass ? "bg-success-subtle text-success" : "bg-error-subtle text-error"
      }`}>
        {ratio.toFixed(1)}:1
      </span>
      <span className="text-overline text-[var(--navy-hint)]">{label}</span>
      <div className="absolute bottom-full left-0 mb-1.5 hidden group-hover:block group-focus-within:block w-56 px-2.5 py-1.5 rounded-xl bg-[var(--navy)] text-overline text-white leading-relaxed shadow-lg z-10">
        {tooltip}
        {!pass && " Aim for 4.5:1 or higher."}
      </div>
    </button>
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
  "Roboto Slab",
  "Arvo",
  "Zilla Slab",
  "Slabo 27px",
];

const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=" +
  FONT_OPTIONS.map((f) => f.replace(/ /g, "+")).join("&family=") +
  "&display=swap";

function FontPicker({ label, value, onChange }: { label: string; value: string; onChange: (font: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <label className="text-sm font-medium mb-1.5 block">{label}</label>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full px-4 py-2.5 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] focus:border-[var(--rose)] focus:outline-none text-left flex items-center justify-between"
      >
        <span className="flex items-center gap-3">
          <span>{value}</span>
          <span className="text-lg text-[var(--navy-hint)]" style={{ fontFamily: `"${value}", sans-serif` }}>Split Post</span>
        </span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full max-h-64 overflow-y-auto rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--card-bg)] shadow-lg">
          {FONT_OPTIONS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => { onChange(f); setOpen(false); }}
              className={`w-full px-4 py-2.5 text-left text-sm hover:bg-[var(--rose)]/10 transition-colors flex items-center justify-between gap-3 ${
                f === value ? "bg-[var(--rose)]/5 text-[var(--rose)]" : "text-[var(--navy)]"
              }`}
            >
              <span className="flex-shrink-0">{f}</span>
              <span className="text-lg text-[var(--navy)] truncate" style={{ fontFamily: `"${f}", sans-serif` }}>Split Post</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface BrandingPanelProps {
  branding: CarouselBranding;
  onChange: (branding: CarouselBranding) => void;
}

export function BrandingPanel({ branding, onChange }: BrandingPanelProps) {
  const update = (partial: Partial<CarouselBranding>) =>
    onChange({ ...branding, ...partial });

  const accentHex = branding.accentColor || branding.primaryColor;
  const textColor = branding.textColor ?? "white";
  const textHex = textColor === "black" ? "#111111" : "#FFFFFF";

  return (
    <div className="space-y-5">
      {/* Contrast ratios — text + accent readability on primary bg */}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <ContrastBadge
          fg={textHex}
          bg={branding.primaryColor}
          label="Text on brand bg"
          tooltip="Checks if your slide text colour is readable on your primary slide background."
        />
        <ContrastBadge
          fg={accentHex}
          bg={branding.primaryColor}
          label="Accent on brand bg"
          tooltip="Checks if your accent colour is readable on your primary slide background."
        />
      </div>

      {/* Colors — 2-column grid: Primary + Accent (no Alternate) */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium mb-1 block">Primary</label>
          <p className="text-overline text-[var(--navy-hint)] mb-1.5">Slide background</p>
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
          <label className="text-sm font-medium mb-1 block">Accent</label>
          <p className="text-overline text-[var(--navy-hint)] mb-1.5">Highlights, buttons & text</p>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={accentHex}
              onChange={(e) => update({ accentColor: e.target.value })}
              className="w-9 h-9 rounded-lg border border-[var(--border)] cursor-pointer"
            />
            <input
              type="text"
              value={accentHex}
              onChange={(e) => update({ accentColor: e.target.value })}
              className="flex-1 px-2.5 py-1.5 rounded-xl border-[1.5px] border-[var(--border)] text-xs text-[var(--navy)] bg-[var(--card-bg)] font-mono focus:border-[var(--rose)] focus:outline-none"
              maxLength={7}
            />
          </div>
        </div>
      </div>

      {/* Slide text colour — pick black for light backgrounds */}
      <div>
        <label className="text-sm font-medium mb-1 block">Slide text colour</label>
        <p className="text-overline text-[var(--navy-hint)] mb-1.5">
          Use black if your primary colour is light
        </p>
        <SingleSelectRow
          options={["White", "Black"]}
          selected={textColor === "black" ? "Black" : "White"}
          onChange={(v) => update({ textColor: v === "Black" ? "black" : "white" })}
        />
      </div>

      {/* Google Fonts stylesheet for preview */}
      <link rel="stylesheet" href={GOOGLE_FONTS_URL} />

      {/* Typography */}
      <FontPicker
        label="Heading font"
        value={branding.headingFont}
        onChange={(f) => update({ headingFont: f })}
      />
      <FontPicker
        label="Body font"
        value={branding.bodyFont || branding.headingFont}
        onChange={(f) => update({ bodyFont: f })}
      />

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

      {/* Logo URL */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Logo</label>
        <p className="text-overline text-[var(--navy-hint)] mb-1.5">Shown in slide footers next to your name</p>
        <input
          type="text"
          value={branding.logoUrl}
          onChange={(e) => update({ logoUrl: e.target.value })}
          placeholder="https://example.com/logo.png"
          className="w-full px-4 py-2.5 rounded-xl border-[1.5px] border-[var(--border)] text-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
        />
        {branding.logoUrl && (
          <div className="mt-2 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={branding.logoUrl}
              alt="Logo preview"
              className="w-12 h-12 rounded-full object-cover border border-[var(--border)]"
              onLoad={(e) => { (e.target as HTMLImageElement).dataset.loaded = "true"; (e.target as HTMLImageElement).nextElementSibling?.classList.add("hidden"); }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; (e.target as HTMLImageElement).nextElementSibling?.classList.remove("hidden"); }}
              referrerPolicy="no-referrer"
            />
            <span className="text-xs text-error hidden">Image failed to load — check the URL is a direct image link</span>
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

      {/* CTA strategy toggle */}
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
              Use comment-trigger CTAs (Instagram only)
            </div>
            <div className="text-xs text-[var(--navy-hint)] mt-0.5 leading-relaxed">
              {branding.useCommentTrigger
                ? <>Generates &ldquo;Comment KEYWORD below&rdquo; CTAs for Instagram DM automation (carousels and Reels). Only keep this on if you have ManyChat or similar set up. Share prompts are still included alongside the keyword trigger.</>
                : <>CTAs will use share-first prompts (&ldquo;Send this to someone who...&rdquo;) optimised for algorithmic reach. No comment-keyword patterns. Enable this toggle if you use ManyChat or similar DM automation.</>
              }
            </div>
          </div>
        </label>
      </div>
    </div>
  );
}
