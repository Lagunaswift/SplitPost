"use client";

interface SingleSelectRowProps {
  options: string[];
  selected: string;
  onChange: (value: string) => void;
}

export function SingleSelectRow({ options, selected, onChange }: SingleSelectRowProps) {
  return (
    <div className="flex gap-2 flex-wrap">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          aria-pressed={selected === opt}
          onClick={() => onChange(opt)}
          className={`px-4 py-2 rounded-full text-body-sm border-[1.5px] transition-all duration-150 ${
            selected === opt
              ? "bg-[var(--navy)] text-[var(--white)] border-[var(--navy)]"
              : "bg-[var(--card-bg)] text-[var(--navy-faint)] border-[var(--border)] hover:border-[var(--navy-hint)]"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
