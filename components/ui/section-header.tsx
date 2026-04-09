import { type ReactNode } from "react";

interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  level?: "h2" | "h3";
}

export function SectionHeader({ title, description, action, level = "h3" }: SectionHeaderProps) {
  const Tag = level;
  const titleClass = level === "h2" ? "text-h4" : "text-h6";

  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <Tag className={`${titleClass} text-[var(--navy)]`}>{title}</Tag>
        {description && (
          <p className="mt-0.5 text-caption text-[var(--navy-hint)]">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
