import { type HTMLAttributes } from "react";

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "circular" | "rectangular";
  width?: string | number;
  height?: string | number;
}

export function Skeleton({ className, variant = "text", width, height, style, ...props }: SkeletonProps) {
  const variantClasses = {
    text: "h-4 rounded",
    circular: "rounded-full",
    rectangular: "rounded-lg",
  };

  return (
    <div
      className={`skeleton-shimmer ${variantClasses[variant]} ${className ?? ""}`}
      style={{ width, height, ...style }}
      {...props}
    />
  );
}

/**
 * Skeleton matching the organic ResultCard layout:
 * header (platform label + char count + copy/retry buttons),
 * body lines, voice check bar.
 */
export function OrganicCardSkeleton() {
  return (
    <div className="rounded-2xl bg-[var(--card-bg)] p-5 border border-[var(--border)]">
      {/* Header: platform label — char count — copy button */}
      <div className="flex items-center justify-between">
        <Skeleton width="25%" height={14} />
        <div className="flex items-center gap-3">
          <Skeleton width={70} height={12} />
          <Skeleton width={56} height={28} variant="rectangular" />
        </div>
      </div>

      {/* Body lines */}
      <div className="mt-4 space-y-2">
        <Skeleton height={16} />
        <Skeleton height={16} />
        <Skeleton height={16} />
        <Skeleton width="80%" height={16} />
      </div>
      <div className="mt-2 space-y-2">
        <Skeleton height={16} />
        <Skeleton width="55%" height={16} />
      </div>

      {/* Voice check bar */}
      <div className="mt-4 rounded-xl bg-[var(--white-deep)] p-3.5">
        <div className="flex items-center gap-3">
          <Skeleton width={24} height={24} variant="circular" />
          <Skeleton width="45%" height={13} />
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton matching the ad AdResultCard layout:
 * coloured header bar, then slot groups each with
 * overline label, variant lines, char count.
 */
export function AdCardSkeleton() {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card-bg)] overflow-hidden">
      {/* Header bar */}
      <div className="px-4 py-3 border-b border-[var(--border)] bg-[var(--white-deep)]">
        <Skeleton width="40%" height={14} />
      </div>

      <div className="p-default space-y-default">
        {/* Slot 1 */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <Skeleton width="25%" height={10} />
            <Skeleton width={70} height={10} />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-start gap-2">
              <Skeleton width={16} height={11} className="mt-1" />
              <div className="flex-1 space-y-1">
                <Skeleton height={14} />
                <Skeleton width={60} height={10} />
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Skeleton width={16} height={11} className="mt-1" />
              <div className="flex-1 space-y-1">
                <Skeleton height={14} />
                <Skeleton width={60} height={10} />
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Skeleton width={16} height={11} className="mt-1" />
              <div className="flex-1 space-y-1">
                <Skeleton width="85%" height={14} />
                <Skeleton width={60} height={10} />
              </div>
            </div>
          </div>
        </div>

        {/* Slot 2 */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <Skeleton width="20%" height={10} />
            <Skeleton width={70} height={10} />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-start gap-2">
              <Skeleton width={16} height={11} className="mt-1" />
              <div className="flex-1 space-y-1">
                <Skeleton height={14} />
                <Skeleton width="70%" height={14} />
                <Skeleton width={60} height={10} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Mode-aware skeleton — picks the right shape. */
export function GenerationCardSkeleton({ mode = "organic" }: { mode?: "organic" | "ads" }) {
  return mode === "ads" ? <AdCardSkeleton /> : <OrganicCardSkeleton />;
}

/* ── Page-level skeletons ─────────────────────────────────────────────── */

/** Shared page header skeleton: colored dot + heading + nav pill buttons. */
function PageHeaderSkeleton({ navCount = 2 }: { navCount?: number }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Skeleton width={20} height={20} variant="circular" />
        <Skeleton width={180} height={24} />
      </div>
      <div className="flex items-center gap-3">
        {Array.from({ length: navCount }).map((_, i) => (
          <Skeleton key={i} width={80} height={32} variant="rectangular" className="rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

/* ── History page ─────────────────────────────────────────────────────── */

function HistoryItemSkeleton() {
  return (
    <div className="flex items-start gap-2 rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-4">
      {/* Star button */}
      <Skeleton width={14} height={14} className="mt-0.5 shrink-0 rounded" />
      {/* Content */}
      <div className="flex-1">
        {/* Date row */}
        <div className="flex items-center justify-between">
          <Skeleton width="40%" height={12} />
          <Skeleton width={80} height={12} />
        </div>
        {/* Pillar label */}
        <Skeleton width="55%" height={14} className="mt-1" />
        {/* Content preview */}
        <Skeleton width="80%" height={14} className="mt-1" />
        {/* Platform pills */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Skeleton width={55} height={20} variant="rectangular" className="rounded-full" />
          <Skeleton width={65} height={20} variant="rectangular" className="rounded-full" />
          <Skeleton width={50} height={20} variant="rectangular" className="rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function HistoryPageSkeleton() {
  return (
    <div>
      <PageHeaderSkeleton navCount={2} />
      {/* Filter toggle */}
      <div className="mt-4 flex items-center gap-3">
        <Skeleton width={100} height={32} variant="rectangular" className="rounded-3xl" />
      </div>
      {/* List */}
      <div className="mt-4 space-y-3">
        <HistoryItemSkeleton />
        <HistoryItemSkeleton />
        <HistoryItemSkeleton />
        <HistoryItemSkeleton />
      </div>
    </div>
  );
}

/* ── Articles page ────────────────────────────────────────────────────── */

function ArticleItemSkeleton() {
  return (
    <div className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-4">
      <div className="flex items-start justify-between">
        {/* Left: title + metadata */}
        <div className="flex-1 min-w-0">
          <Skeleton width="55%" height={14} />
          <div className="mt-1 flex items-center gap-3">
            <Skeleton width={55} height={11} />
            <Skeleton width={60} height={11} />
            <Skeleton width={65} height={11} />
            <Skeleton width={70} height={11} />
          </div>
        </div>
        {/* Right: action buttons */}
        <div className="flex items-center gap-2 ml-3">
          <Skeleton width={65} height={26} variant="rectangular" className="rounded-3xl" />
          <Skeleton width={52} height={26} variant="rectangular" className="rounded-3xl" />
        </div>
      </div>
      {/* Content preview */}
      <Skeleton width="95%" height={14} className="mt-2" />
      <Skeleton width="70%" height={14} className="mt-1" />
    </div>
  );
}

export function ArticlesPageSkeleton() {
  return (
    <div>
      <PageHeaderSkeleton navCount={2} />
      {/* Count + Add Article row */}
      <div className="mt-6 flex items-center justify-between">
        <Skeleton width={80} height={14} />
        <Skeleton width={100} height={32} variant="rectangular" className="rounded-3xl" />
      </div>
      {/* List */}
      <div className="mt-4 space-y-3">
        <ArticleItemSkeleton />
        <ArticleItemSkeleton />
        <ArticleItemSkeleton />
      </div>
    </div>
  );
}

/* ── Project page ─────────────────────────────────────────────────────── */

export function ProjectPageSkeleton() {
  return (
    <div>
      {/* Header: dot + name + nav links (History, Articles, Edit Voice, trash) */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton width={20} height={20} variant="circular" />
          <Skeleton width={200} height={24} />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton width={70} height={32} variant="rectangular" className="rounded-3xl" />
          <Skeleton width={70} height={32} variant="rectangular" className="rounded-3xl" />
          <Skeleton width={80} height={32} variant="rectangular" className="rounded-3xl" />
          <Skeleton width={32} height={32} variant="circular" />
        </div>
      </div>
      {/* Description */}
      <Skeleton width="50%" height={14} className="mt-1" />

      {/* Main 3-col grid */}
      <div className="mt-section grid gap-default lg:grid-cols-3 lg:items-start">
        {/* Sidebar form */}
        <div className="lg:col-span-1 space-y-snug">
          {/* Pillar selector */}
          <div>
            <Skeleton width={110} height={14} className="mb-1" />
            <Skeleton height={44} variant="rectangular" className="rounded-xl" />
          </div>
          {/* Platforms */}
          <div>
            <Skeleton width={80} height={14} className="mb-2" />
            <div className="flex flex-wrap gap-2">
              <Skeleton width={80} height={32} variant="rectangular" className="rounded-full" />
              <Skeleton width={70} height={32} variant="rectangular" className="rounded-full" />
              <Skeleton width={90} height={32} variant="rectangular" className="rounded-full" />
              <Skeleton width={65} height={32} variant="rectangular" className="rounded-full" />
              <Skeleton width={75} height={32} variant="rectangular" className="rounded-full" />
            </div>
            <Skeleton width={140} height={11} className="mt-1.5" />
          </div>
          {/* Master content textarea */}
          <div>
            <Skeleton width={140} height={14} className="mb-1" />
            <Skeleton height={200} variant="rectangular" className="rounded-xl" />
            <div className="mt-1 flex items-center justify-between">
              <Skeleton width={100} height={12} />
              <Skeleton width={160} height={12} />
            </div>
          </div>
          {/* Generate button */}
          <Skeleton height={48} variant="rectangular" className="rounded-3xl" />
        </div>

        {/* Results area — empty state */}
        <div className="lg:col-span-2 flex items-center justify-center py-20">
          <Skeleton width={260} height={14} />
        </div>
      </div>
    </div>
  );
}

/* ── Voice editor page ────────────────────────────────────────────────── */

/** A single voice editor section with label + children. */
function VoiceSectionSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-8 pb-8 border-b border-[var(--border-light)]">
      {/* Section label (e.g. "VOICE IDENTITY") */}
      <Skeleton width={120} height={11} className="mb-4" />
      {children}
    </div>
  );
}

export function VoicePageSkeleton() {
  return (
    <div className="mx-auto max-w-2xl pb-20">
      {/* Header: back button + heading + project name */}
      <div className="mb-8">
        <Skeleton width={120} height={14} className="mb-2" />
        <Skeleton width={160} height={24} />
        <Skeleton width={140} height={14} className="mt-1" />
      </div>

      {/* Section 1: Voice identity */}
      <VoiceSectionSkeleton>
        {/* Authority model */}
        <Skeleton width={110} height={14} className="mb-2" />
        <div className="flex flex-wrap gap-2 mb-4">
          <Skeleton width={90} height={34} variant="rectangular" className="rounded-xl" />
          <Skeleton width={100} height={34} variant="rectangular" className="rounded-xl" />
          <Skeleton width={80} height={34} variant="rectangular" className="rounded-xl" />
        </div>
        {/* Tone description */}
        <Skeleton width={130} height={14} className="mb-1.5" />
        <Skeleton height={56} variant="rectangular" className="rounded-xl" />
        {/* Formality */}
        <Skeleton width={80} height={14} className="mt-4 mb-1.5" />
        <div className="flex gap-2">
          {["Casual", "Conversational", "Professional", "Academic"].map((_, i) => (
            <Skeleton key={i} width={95} height={34} variant="rectangular" className="rounded-xl" />
          ))}
        </div>
        {/* Person */}
        <Skeleton width={60} height={14} className="mt-4 mb-1.5" />
        <div className="flex gap-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} width={85} height={34} variant="rectangular" className="rounded-xl" />
          ))}
        </div>
      </VoiceSectionSkeleton>

      {/* Section 2: Language rules */}
      <VoiceSectionSkeleton>
        <div className="space-y-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i}>
              <Skeleton width={100 + i * 10} height={14} className="mb-1.5" />
              <div className="flex gap-2">
                <Skeleton width={70} height={34} variant="rectangular" className="rounded-xl" />
                <Skeleton width={90} height={34} variant="rectangular" className="rounded-xl" />
                {i < 4 && <Skeleton width={80} height={34} variant="rectangular" className="rounded-xl" />}
              </div>
            </div>
          ))}
        </div>
      </VoiceSectionSkeleton>

      {/* Section 3: Banned phrases */}
      <VoiceSectionSkeleton>
        <Skeleton width="70%" height={14} className="mb-4" />
        <Skeleton width={110} height={14} className="mb-2" />
        <div className="flex flex-wrap gap-2">
          {[80, 90, 70, 100, 85, 95, 75, 110].map((w, i) => (
            <Skeleton key={i} width={w} height={30} variant="rectangular" className="rounded-3xl" />
          ))}
        </div>
        <Skeleton width={120} height={14} className="mt-4 mb-2" />
        <div className="flex flex-wrap gap-2">
          {[70, 90, 80, 60, 100].map((w, i) => (
            <Skeleton key={i} width={w} height={30} variant="rectangular" className="rounded-3xl" />
          ))}
        </div>
      </VoiceSectionSkeleton>

      {/* Section 4: Vocabulary & patterns */}
      <VoiceSectionSkeleton>
        <Skeleton width={140} height={14} className="mb-2" />
        <div className="flex flex-wrap gap-2 mb-6">
          {[75, 95, 85, 70, 100, 90].map((w, i) => (
            <Skeleton key={i} width={w} height={30} variant="rectangular" className="rounded-3xl" />
          ))}
        </div>
        <Skeleton width={170} height={14} className="mb-2" />
        <div className="flex flex-wrap gap-2 mb-4">
          {[110, 90, 120, 100].map((w, i) => (
            <Skeleton key={i} width={w} height={30} variant="rectangular" className="rounded-3xl" />
          ))}
        </div>
        {/* Pattern card */}
        <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] space-y-1.5">
          <Skeleton width="60%" height={14} />
          <Skeleton width="80%" height={12} />
          <Skeleton width="75%" height={12} />
        </div>
      </VoiceSectionSkeleton>

      {/* Section 5: Content pillars */}
      <VoiceSectionSkeleton>
        <Skeleton width="65%" height={14} className="mb-4" />
        <div className="flex flex-wrap gap-2 mb-4">
          {[90, 100, 80, 110, 95].map((w, i) => (
            <Skeleton key={i} width={w} height={30} variant="rectangular" className="rounded-3xl" />
          ))}
        </div>
        <Skeleton width={140} height={11} className="mb-2" />
        {/* Pillar cards */}
        {[1, 2, 3].map((i) => (
          <div key={i} className="p-4 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] mt-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-2">
                <Skeleton width="40%" height={14} />
                <Skeleton width="90%" height={12} />
              </div>
              <Skeleton width={45} height={11} />
            </div>
          </div>
        ))}
      </VoiceSectionSkeleton>

      {/* Sticky save bar */}
      <div className="sticky bottom-0 bg-[var(--white)]/95 backdrop-blur-sm border-t border-[var(--border-light)] py-4 px-6 -mx-6 flex items-center justify-end gap-3">
        <Skeleton width={120} height={40} variant="rectangular" className="rounded-3xl" />
      </div>
    </div>
  );
}

/* ── Dashboard page ───────────────────────────────────────────────────── */

function ProjectCardSkeleton() {
  return (
    <div className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] overflow-hidden">
      <div className="p-5 sm:p-6">
        {/* Color dot + project name */}
        <div className="flex items-center gap-3 pr-8">
          <Skeleton width={16} height={16} variant="circular" />
          <Skeleton width="60%" height={16} />
        </div>
        {/* Description */}
        <Skeleton width="90%" height={14} className="mt-2" />
        <Skeleton width="65%" height={14} className="mt-1" />
        {/* Platform pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <Skeleton width={65} height={22} variant="rectangular" className="rounded-full" />
          <Skeleton width={55} height={22} variant="rectangular" className="rounded-full" />
          <Skeleton width={50} height={22} variant="rectangular" className="rounded-full" />
        </div>
        {/* Pillar count */}
        <Skeleton width={70} height={12} className="mt-3" />
      </div>
    </div>
  );
}

export function DashboardPageSkeleton() {
  return (
    <div>
      {/* Project grid */}
      <div className="mt-section grid gap-snug sm:grid-cols-2 lg:grid-cols-3">
        <ProjectCardSkeleton />
        <ProjectCardSkeleton />
        <ProjectCardSkeleton />
      </div>

      {/* Usage + Activity grid */}
      <div className="mt-section grid gap-default lg:grid-cols-3">
        {/* Usage widget */}
        <div className="rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-default">
          <Skeleton width={130} height={14} />
          <div className="mt-3 flex items-end gap-2">
            <Skeleton width={50} height={32} />
            <Skeleton width={80} height={14} className="mb-1" />
          </div>
          <Skeleton height={8} variant="rectangular" className="mt-2 rounded-full" />
          <div className="mt-4 pt-4 border-t border-[var(--border-light)]">
            <Skeleton width={120} height={12} className="mb-2" />
            <div className="space-y-1.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between">
                  <Skeleton width={70} height={12} />
                  <Skeleton width={20} height={12} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Activity feed */}
        <div className="lg:col-span-2 rounded-2xl bg-[var(--card-bg)] border border-[var(--border)] p-default">
          <Skeleton width={120} height={14} />
          <div className="mt-3 space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between rounded-xl px-3 py-2">
                <div className="flex items-center gap-3 min-w-0">
                  <Skeleton width={12} height={12} variant="circular" />
                  <div>
                    <Skeleton width={180 + i * 10} height={14} />
                    <div className="flex gap-1.5 mt-0.5">
                      <Skeleton width={55} height={10} />
                      <Skeleton width={45} height={10} />
                    </div>
                  </div>
                </div>
                <Skeleton width={50} height={12} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
