"use client";

import { forwardRef, useRef, useState, useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";

/* ── Variant definitions ──────────────────────── */

const variants = {
  default: [
    "bg-brand text-brand-foreground",
    "hover:bg-brand-hover",
    "active:bg-brand-active active:scale-[0.98]",
    "transition-all duration-base ease-spring",
  ].join(" "),

  secondary: [
    "bg-accent-subtle text-accent-foreground border border-accent/30",
    "hover:bg-accent hover:text-cream-50 hover:border-accent",
    "active:scale-[0.98]",
    "transition-all duration-base ease-spring",
  ].join(" "),

  outline: [
    "bg-transparent text-text-primary border border-border-default",
    "hover:bg-surface-hover hover:border-border-hover",
    "active:scale-[0.98]",
    "transition-all duration-base ease-spring",
  ].join(" "),

  ghost: [
    "text-text-primary",
    "hover:bg-surface-hover",
    "transition-colors duration-fast",
  ].join(" "),

  destructive: [
    "bg-error text-cream-50",
    "hover:bg-error-strong",
    "active:scale-[0.98]",
    "transition-all duration-base ease-spring",
  ].join(" "),
} as const;

const sizes = {
  sm: "h-11 px-3 text-caption gap-1.5 rounded-2xl",
  md: "h-11 px-5 text-body-sm gap-2 rounded-3xl",
  lg: "h-12 px-6 text-body gap-2 rounded-3xl",
  icon: "h-11 w-11 rounded-full justify-center",
} as const;

/* ── Spinner ──────────────────────────────────── */

function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={`animate-spin ${className ?? "h-4 w-4"}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  );
}

/* ── Button ───────────────────────────────────── */

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
  loadingText?: string;
  children: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "md", loading, loadingText, children, disabled, ...props }, ref) => {
    const innerRef = useRef<HTMLButtonElement>(null);
    const [minWidth, setMinWidth] = useState<number | undefined>();

    useEffect(() => {
      if (loading && innerRef.current && !minWidth) {
        setMinWidth(innerRef.current.offsetWidth);
      }
      if (!loading) {
        setMinWidth(undefined);
      }
    }, [loading, minWidth]);

    return (
      <button
        ref={(el) => {
          (innerRef as React.MutableRefObject<HTMLButtonElement | null>).current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) (ref as React.MutableRefObject<HTMLButtonElement | null>).current = el;
        }}
        className={[
          "inline-flex items-center justify-center font-medium whitespace-nowrap",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page",
          "disabled:pointer-events-none disabled:opacity-50",
          variants[variant],
          sizes[size],
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        style={minWidth ? { minWidth } : undefined}
        {...props}
      >
        {loading ? (
          <>
            <Spinner />
            {loadingText ? <span>{loadingText}</span> : null}
          </>
        ) : (
          children
        )}
      </button>
    );
  },
);

Button.displayName = "Button";
