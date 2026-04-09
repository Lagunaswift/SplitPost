"use client";

interface PathSelectProps {
  selectedPath: "guided" | "extract";
  onPathChange: (path: "guided" | "extract") => void;
}

export function PathSelect({ selectedPath, onPathChange }: PathSelectProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {/* Path A: Guided */}
      <button
        type="button"
        onClick={() => onPathChange("guided")}
        className={`relative text-left p-5 rounded-2xl border-[1.5px] transition-all duration-150 ${
          selectedPath === "guided"
            ? "border-[var(--sage)] bg-[var(--sage-light)]"
            : "border-[var(--border)] bg-[var(--card-bg)] hover:border-[var(--navy-hint)]"
        }`}
      >
        <div className="flex items-start justify-between mb-3">
          <span className="text-2xl">🧭</span>
          <div
            className="w-[18px] h-[18px] rounded-full border-2 flex-shrink-0 flex items-center justify-center"
            style={{
              borderColor:
                selectedPath === "guided" ? "var(--sage)" : "var(--border)",
            }}
          >
            <div
              className="w-2 h-2 rounded-full bg-[var(--sage)] transition-transform"
              style={{
                transform:
                  selectedPath === "guided" ? "scale(1)" : "scale(0)",
              }}
            />
          </div>
        </div>
        <h3 className="text-[15px] font-semibold text-[var(--navy)] mb-1">
          Guide me through it
        </h3>
        <p className="text-body-sm text-[var(--navy-faint)] leading-relaxed mb-3">
          Answer questions about your tone, language rules, and content style.
          We&apos;ll build your voice profile step by step.
        </p>
        <span className="inline-block px-2.5 py-0.5 rounded-full text-overline font-medium bg-[var(--sage)] text-white">
          ~5 min
        </span>
      </button>

      {/* Path B: Extract */}
      <button
        type="button"
        onClick={() => onPathChange("extract")}
        className={`relative text-left p-5 rounded-2xl border-[1.5px] transition-all duration-150 ${
          selectedPath === "extract"
            ? "border-[var(--rose)] bg-[var(--rose-light)]"
            : "border-[var(--border)] bg-[var(--card-bg)] hover:border-[var(--navy-hint)]"
        }`}
      >
        <div className="flex items-start justify-between mb-3">
          <span className="text-2xl">✨</span>
          <div
            className="w-[18px] h-[18px] rounded-full border-2 flex-shrink-0 flex items-center justify-center"
            style={{
              borderColor:
                selectedPath === "extract" ? "var(--rose)" : "var(--border)",
            }}
          >
            <div
              className="w-2 h-2 rounded-full bg-[var(--rose)] transition-transform"
              style={{
                transform:
                  selectedPath === "extract" ? "scale(1)" : "scale(0)",
              }}
            />
          </div>
        </div>
        <h3 className="text-[15px] font-semibold text-[var(--navy)] mb-1">
          Extract from my content
        </h3>
        <p className="text-body-sm text-[var(--navy-faint)] leading-relaxed mb-3">
          Paste existing posts or writing samples and we&apos;ll analyse your
          voice automatically.
        </p>
        <span className="inline-block px-2.5 py-0.5 rounded-full text-overline font-medium bg-[var(--rose)] text-white">
          ~2 min
        </span>
      </button>
    </div>
  );
}
