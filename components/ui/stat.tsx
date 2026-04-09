import { type ReactNode } from "react";

interface StatProps {
  label: string;
  value: string | number;
  unit?: string;
  trend?: "up" | "down" | "flat";
  trendValue?: string;
  icon?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}

const sizeClasses = {
  sm: "text-h3",
  md: "text-h2",
  lg: "text-h1",
  xl: "text-display-sm",
};

const trendColors = {
  up: "text-[var(--sage-deep)]",
  down: "text-[var(--rose-deep)]",
  flat: "text-[var(--navy-hint)]",
};

const trendArrows = {
  up: "\u2191",
  down: "\u2193",
  flat: "\u2192",
};

export function Stat({ label, value, unit, trend, trendValue, icon, size = "md" }: StatProps) {
  return (
    <div>
      <p className="text-overline uppercase text-[var(--navy-hint)] flex items-center gap-tight">
        {icon}
        {label}
      </p>
      <div className="mt-1 flex items-end gap-2">
        <span className={`${sizeClasses[size]} font-display text-[var(--navy)]`}>
          {typeof value === "number" ? value.toLocaleString() : value}
        </span>
        {unit && (
          <span className="text-body-sm text-[var(--navy-hint)] mb-1">{unit}</span>
        )}
      </div>
      {trend && trendValue && (
        <p className={`mt-0.5 text-caption ${trendColors[trend]}`}>
          {trendArrows[trend]} {trendValue}
        </p>
      )}
    </div>
  );
}
