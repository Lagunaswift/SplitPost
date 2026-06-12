"use client";

interface ToggleChipProps {
  label: string;
  active: boolean;
  variant: "ban" | "use";
  onClick: () => void;
}

export function ToggleChip({ label, active, variant, onClick }: ToggleChipProps) {
  const base = "px-3.5 py-1.5 min-h-[44px] rounded-full text-body-sm cursor-pointer transition-all duration-150 select-none border-[1.5px]";
  const styles = active
    ? variant === "ban"
      ? "bg-[var(--rose-light)] text-[var(--rose-deep)] border-[var(--rose)]"
      : "bg-[var(--sage-light)] text-[var(--sage-dark)] border-[var(--sage)]"
    : "bg-[var(--card-bg)] text-[var(--navy-faint)] border-[var(--border)] hover:border-[var(--navy-hint)]";

  return (
    <button type="button" className={`${base} ${styles}`} onClick={onClick} aria-pressed={active}>
      {label}
    </button>
  );
}
