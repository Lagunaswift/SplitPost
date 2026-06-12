"use client";

import { useEffect, useRef, useState } from "react";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface SelectProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  className?: string;
  placeholder?: string;
  "aria-label"?: string;
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  className = "",
  placeholder,
  "aria-label": ariaLabel,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const computeInitialIndex = () => {
    const enabledIndices = options.map((o, i) => (!o.disabled ? i : -1)).filter((i) => i >= 0);
    const currentIdx = options.findIndex((o) => o.value === value);
    return currentIdx >= 0 ? currentIdx : enabledIndices[0] ?? 0;
  };

  useEffect(() => {
    if (!open) return;

    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  useEffect(() => {
    if (open && focusedIndex >= 0) {
      optionRefs.current[focusedIndex]?.focus();
    }
  }, [open, focusedIndex]);

  function handleListKeyDown(e: React.KeyboardEvent) {
    const enabledIndices = options.map((o, i) => (!o.disabled ? i : -1)).filter((i) => i >= 0);
    if (!enabledIndices.length) return;

    switch (e.key) {
      case "ArrowDown": {
        e.preventDefault();
        const pos = enabledIndices.indexOf(focusedIndex);
        setFocusedIndex(enabledIndices[Math.min(pos + 1, enabledIndices.length - 1)]);
        break;
      }
      case "ArrowUp": {
        e.preventDefault();
        const pos = enabledIndices.indexOf(focusedIndex);
        setFocusedIndex(enabledIndices[Math.max(pos - 1, 0)]);
        break;
      }
      case "Home":
        e.preventDefault();
        setFocusedIndex(enabledIndices[0]);
        break;
      case "End":
        e.preventDefault();
        setFocusedIndex(enabledIndices[enabledIndices.length - 1]);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        break;
    }
  }

  const selected = options.find((o) => o.value === value);
  const triggerClass =
    "mt-1 block w-full rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--card-bg)] px-4 py-3 text-body-sm text-[var(--navy)] focus:border-[var(--rose)] focus:outline-none text-left flex items-center justify-between";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setOpen((o) => {
            if (!o) setFocusedIndex(computeInitialIndex());
            return !o;
          });
        }}
        onKeyDown={(e) => {
          if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !open) {
            e.preventDefault();
            setFocusedIndex(computeInitialIndex());
            setOpen(true);
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={triggerClass}
      >
        <span className={selected ? "" : "text-[var(--navy-hint)]"}>
          {selected?.label ?? placeholder ?? ""}
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          className={`ml-2 flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path
            d="M2.5 4.5L6 8L9.5 4.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        <div
          role="listbox"
          onKeyDown={handleListKeyDown}
          className="absolute left-0 right-0 mt-1 z-50 rounded-xl border-[1.5px] border-[var(--border)] bg-[var(--card-bg)] shadow-lg max-h-64 overflow-auto"
        >
          {options.map((option, i) => {
            const isSelected = option.value === value;
            return (
              <button
                key={option.value}
                ref={(el) => { optionRefs.current[i] = el; }}
                type="button"
                role="option"
                aria-selected={isSelected}
                tabIndex={focusedIndex === i ? 0 : -1}
                disabled={option.disabled}
                onClick={() => {
                  if (option.disabled) return;
                  onChange(option.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!option.disabled) {
                      onChange(option.value);
                      setOpen(false);
                      triggerRef.current?.focus();
                    }
                  }
                }}
                className={`w-full text-left px-4 py-2.5 text-body-sm transition-colors ${
                  option.disabled
                    ? "text-[var(--navy-hint)] cursor-not-allowed"
                    : isSelected
                      ? "bg-[var(--rose)]/10 text-[var(--rose)]"
                      : "text-[var(--navy)] hover:bg-[var(--rose)]/5"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
