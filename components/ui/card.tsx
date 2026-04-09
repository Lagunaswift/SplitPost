import { forwardRef, type HTMLAttributes } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, interactive, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={[
          "rounded-2xl border border-[var(--border)] bg-[var(--card-bg)]",
          interactive && [
            "transition-all duration-base ease-spring",
            "hover:border-rose-500/40",
            "hover:shadow-[0_4px_16px_-8px_rgba(196,122,138,0.25)]",
            "cursor-pointer",
          ].join(" "),
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      >
        {children}
      </div>
    );
  },
);

Card.displayName = "Card";

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={`px-default py-snug border-b border-[var(--border)] ${className ?? ""}`} {...props} />
  ),
);
CardHeader.displayName = "CardHeader";

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={`p-default space-y-snug ${className ?? ""}`} {...props} />
  ),
);
CardContent.displayName = "CardContent";
