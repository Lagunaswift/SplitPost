interface ShippedBadgeProps {
  shippedAt: string | null;
  releasePostUrl: string | null;
}

export function ShippedBadge({ shippedAt, releasePostUrl }: ShippedBadgeProps) {
  const dateLabel = shippedAt
    ? new Date(shippedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : null;

  return (
    <div className="flex items-center gap-2 flex-wrap mt-1.5">
      <span className="inline-flex items-center rounded-full bg-[var(--sage-light)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--sage-deep)]">
        Shipped
      </span>
      {dateLabel && (
        <span className="text-[11px] text-[var(--navy-hint)]">
          {dateLabel}
        </span>
      )}
      {releasePostUrl && (
        <>
          <span className="text-[var(--navy-hint)]">&middot;</span>
          <a
            href={releasePostUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-[var(--rose)] hover:underline"
            data-track="roadmap_release_post"
          >
            Read the release post
          </a>
        </>
      )}
    </div>
  );
}
