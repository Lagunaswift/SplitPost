import { type ReactNode } from "react";
import Link from "next/link";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void } | { label: string; href: string };
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      {icon && (
        <div className="mb-3 text-[var(--navy-hint)] opacity-40">
          {icon}
        </div>
      )}
      <p className="text-body-sm text-[var(--navy-faint)]">{title}</p>
      {description && (
        <p className="mt-1 text-caption text-[var(--navy-hint)] max-w-sm">{description}</p>
      )}
      {action && (
        "href" in action ? (
          <Link
            href={action.href}
            className="mt-4 inline-block rounded-3xl bg-[var(--rose)] px-6 py-3 text-body-sm font-medium text-white hover:shadow-md transition-shadow"
          >
            {action.label}
          </Link>
        ) : (
          <button
            onClick={action.onClick}
            className="mt-4 rounded-3xl bg-[var(--rose)] px-6 py-3 text-body-sm font-medium text-white hover:shadow-md transition-shadow"
          >
            {action.label}
          </button>
        )
      )}
    </div>
  );
}
