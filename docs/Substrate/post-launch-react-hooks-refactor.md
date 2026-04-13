# Post-launch refactor: react-hooks/purity and react-hooks/set-state-in-effect

Six sites currently disabled with `eslint-disable-next-line` comments. Each one is correct at runtime but violates the React 19 strictness rules that `eslint-plugin-react-hooks` v5 promoted to errors. Goal: remove every disable comment without changing user-visible behaviour.

Apply in any order. Each spec is independent.

---

## 1. `components/analytics-tracker.tsx`

### Problem
`useRef<number>(Date.now())` calls an impure function during render. The session-mounted timestamp can drift if React re-renders the component (concurrent rendering, Strict Mode double-invoke), producing a slightly different "start" than the user's actual mount.

### Fix
Defer the timestamp capture to a mount effect. The bounce handler reads the ref, which is guaranteed to be set before any `pagehide` event fires (effects run after mount, `pagehide` requires the document to be active first).

### Replacement code

Change the ref declaration:

```ts
const sessionMountedAtRef = useRef<number | null>(null);
```

Add a mount effect immediately after the existing pathname-reset effect (anywhere before the bounce effect is fine):

```ts
// Capture session start timestamp on mount. Done in an effect rather than
// useRef initializer so the value is stable across re-renders.
useEffect(() => {
  sessionMountedAtRef.current = Date.now();
}, []);
```

Update the bounce handler to handle the (impossible in practice) null case explicitly:

```ts
useEffect(() => {
  const onPagehide = () => {
    if (bounceFiredRef.current) return;
    const startedAt = sessionMountedAtRef.current;
    if (startedAt === null) return;
    const elapsed = Date.now() - startedAt;
    if (elapsed >= BOUNCE_THRESHOLD_MS) return;
    if (hasNavigatedRef.current) return;
    bounceFiredRef.current = true;
    fireQuickBounce({
      time_on_page_ms: elapsed,
      pathname: window.location.pathname,
    });
  };
  window.addEventListener("pagehide", onPagehide);
  return () => window.removeEventListener("pagehide", onPagehide);
}, []);
```

Remove the disable comment.

### Behavioural difference
The captured `startedAt` is now post-mount instead of mid-render. In practice this is microseconds later and arguably more accurate. The bounce window of 10s is unaffected.

---

## 2. `components/ui/BugReportModal.tsx`

### Problem
The "reset state when modal closes" effect calls four setters synchronously when `isOpen` flips false. This is the textbook anti-pattern the rule is designed to catch. The deeper issue is structural: the component is always mounted (via `if (!isOpen) return null`), so state persists across opens.

### Fix
Move the reset to event handlers and remove the effect entirely. Two handlers need to trigger the reset: explicit close (`handleClose`) and auto-close after success.

### Replacement code

Delete the entire reset effect (lines 50 to 57):

```ts
// Reset on close
useEffect(() => {
  if (!isOpen) {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- modal reset, deferred to post-launch
    setUserMessage("");
    setStatus("idle");
    setReportId("");
    setSubmitError("");
  }
}, [isOpen]);
```

Extract the reset into a function and call it from both close paths. Replace the existing `handleClose` callback:

```ts
const resetState = useCallback(() => {
  setUserMessage("");
  setStatus("idle");
  setReportId("");
  setSubmitError("");
}, []);

const handleClose = useCallback(() => {
  if (status === "submitting") return;
  resetState();
  onClose();
}, [status, onClose, resetState]);
```

Update the auto-close effect to call `handleClose` instead of `onClose` directly:

```ts
useEffect(() => {
  if (status === "success") {
    autoCloseRef.current = setTimeout(handleClose, 3000);
    return () => clearTimeout(autoCloseRef.current);
  }
}, [status, handleClose]);
```

### Caller verification
This change is safe as long as no parent calls `onClose` while keeping the modal mounted via something other than the modal's own UI (it shouldn't, but worth a grep for `setBugReportOpen(false)` or whatever the close pattern is). If any parent does, that parent needs to call the modal's close path or the state will be stale on next open.

A more bulletproof alternative: lift the conditional to the parent so the component fully unmounts.

```tsx
// Parent
{bugReportOpen && (
  <BugReportModal
    isOpen={true}
    onClose={() => setBugReportOpen(false)}
    {...props}
  />
)}
```

Then delete `if (!isOpen) return null` from the modal. Pick this if grep reveals more than one callsite.

---

## 3. `components/ui/AuthorityModelSelector.tsx`

### Problem
The `setFading(true) -> setTimeout -> setPreviewText/Label -> setFading(false)` pattern triggers a cascade of renders inside an effect. It also stores derived data (preview text/label) as state, which is wrong: that data is fully determined by `selected` and `AUTHORITY_MODELS`.

### Fix
Derive `previewText` and `previewLabel` from `selected` directly. Replace the JS-driven fade with a CSS animation keyed on `selected`, so React handles the visual transition by remounting the preview block.

### Replacement code (full file)

```tsx
"use client";

import { AUTHORITY_MODELS } from "@/components/onboarding/presets/AUTHORITY_MODELS";

interface AuthorityModelSelectorProps {
  selected: string;
  onChange: (key: string) => void;
  customValue: string;
  onCustomChange: (value: string) => void;
}

export function AuthorityModelSelector({
  selected,
  onChange,
  customValue,
  onCustomChange,
}: AuthorityModelSelectorProps) {
  const model = AUTHORITY_MODELS.find((m) => m.key === selected);
  const previewText = model?.exampleText ?? "";
  const previewLabel = model?.label ?? "";

  return (
    <div>
      <div className="flex flex-col border border-[var(--border)] rounded-2xl overflow-hidden">
        {AUTHORITY_MODELS.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => onChange(m.key)}
            className={`flex items-start gap-3 px-4 py-3.5 text-left border-b border-[var(--border-light)] last:border-b-0 transition-colors ${
              selected === m.key ? "bg-[var(--rose-light)]" : "hover:bg-[var(--white-deep)]"
            }`}
          >
            <div
              className="w-[18px] h-[18px] rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center"
              style={{ borderColor: selected === m.key ? "var(--rose)" : "var(--border)" }}
            >
              <div
                className="w-2 h-2 rounded-full bg-[var(--rose)] transition-transform"
                style={{ transform: selected === m.key ? "scale(1)" : "scale(0)" }}
              />
            </div>
            <div>
              <div className="text-body-sm font-medium">{m.label}</div>
              <div className="text-caption text-[var(--navy-faint)] mt-0.5">{m.description}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Live preview. `key={selected}` forces React to unmount/remount on
          change, which restarts the CSS fade-in animation defined in globals. */}
      {previewText && (
        <div key={selected} className="mt-5 border border-[var(--border)] rounded-2xl overflow-hidden animate-authority-fade">
          <div className="px-4 py-2.5 border-b border-[var(--border-light)] flex items-center justify-between">
            <span className="font-mono text-overline tracking-wider uppercase text-[var(--navy-hint)]">
              Same content, different voice
            </span>
            <span className="text-overline font-medium px-2.5 py-0.5 rounded-xl bg-[var(--rose-light)] text-[var(--rose-deep)]">
              {previewLabel}
            </span>
          </div>
          <div className="px-4 py-4">
            <p className="text-body-sm leading-relaxed">
              {previewText}
            </p>
            <div className="mt-3 pt-3 border-t border-[var(--border-light)] text-overline text-[var(--navy-hint)] leading-relaxed">
              <strong className="font-medium text-[var(--navy-faint)]">Source:</strong>{" "}
              &quot;Most AI-generated content sounds generic because tools loosely match tone without enforcing voice rules.&quot;
            </div>
          </div>
        </div>
      )}

      <input
        type="text"
        value={customValue}
        onChange={(e) => onCustomChange(e.target.value)}
        placeholder="None of these? Describe your own..."
        className="mt-4 w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--border)] text-body-sm text-[var(--navy)] bg-[var(--card-bg)] placeholder:text-[var(--navy-hint)] focus:border-[var(--rose)] focus:outline-none"
      />
    </div>
  );
}
```

Add the keyframe to `app/globals.css` (or wherever your global styles live):

```css
@keyframes authority-fade-in {
  from { opacity: 0; transform: translateY(2px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-authority-fade {
  animation: authority-fade-in 200ms ease-out;
}
```

### Behavioural difference
The fade-out half (200ms blank, then content swap) is gone. The new transition is fade-in only on change, which feels snappier. If you want to keep the crossfade, use a Tailwind `transition` plugin or layer two blocks with absolute positioning. Snappier is probably better for an onboarding step.

---

## 4. `hooks/useCyclingMessages.ts`

### Problem
`setIndex(0)` in an effect on `[messages]` is a "reset state when prop changes" anti-pattern. React's official guidance is to do this during render with a previous-value comparison, which lets React bail out before committing the wrong value.

### Fix
Use the `useState` + previous-prop comparison pattern documented at https://react.dev/reference/react/useState#storing-information-from-previous-renders.

### Replacement code (full file)

```ts
import { useState, useEffect } from "react";

interface UseCyclingMessagesOptions {
  messages: string[];
  intervalMs?: number;   // time between message changes (default 1800ms)
  fadeMs?: number;       // fade duration in ms (default 300ms), for CSS reference only
}

export function useCyclingMessages({
  messages,
  intervalMs = 1800,
}: UseCyclingMessagesOptions): string {
  const [index, setIndex] = useState(0);
  const [prevMessages, setPrevMessages] = useState(messages);

  // Reset index when messages array reference changes. Setting state during
  // render is the canonical pattern for "derive state from props": React
  // bails out and re-renders with the corrected state before committing.
  if (prevMessages !== messages) {
    setPrevMessages(messages);
    setIndex(0);
  }

  useEffect(() => {
    if (messages.length <= 1) return;

    const interval = setInterval(() => {
      setIndex((i) => (i + 1) % messages.length);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [messages, intervalMs]);

  return messages[index] ?? "";
}
```

### Caller verification
The `messages` array is compared by reference. If any caller passes a new array literal on every render (`messages={["a", "b"]}`), the reset will fire every render and the cycle will never advance. Grep for `useCyclingMessages(` and confirm callers either memoize the array or define it as a module-level const. If any don't, fix them or wrap in `useMemo`.

---

## 5. `hooks/useUsage.ts`

### Problem
The lint rule flags `refresh()` in the effect because static analysis sees a function that contains `setState`. The actual setState is post-await, which is fine, but the rule can't tell. Inlining the async logic in the effect (with proper cleanup) makes the intent explicit and satisfies the rule.

### Fix
Inline the fetch in a mount effect with cancellation. Keep `refresh` as a separate callback for the manual-refresh API.

### Replacement code (full file)

```ts
"use client";

import { useState, useEffect, useCallback } from "react";
import { checkUsageLimit } from "@/lib/usage";

export function useUsage(userId: string | undefined) {
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const u = await checkUsageLimit(userId);
    setUsage({ used: u.used, limit: u.limit });
  }, [userId]);

  // Initial fetch on mount or when userId changes. Inlined here (rather than
  // calling refresh()) so the lint rule can see the async/cleanup boundary.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    checkUsageLimit(userId).then((u) => {
      if (!cancelled) setUsage({ used: u.used, limit: u.limit });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { usage, refresh };
}
```

### Behavioural difference
The cancellation flag is new. If `userId` changes mid-fetch, the stale response no longer overwrites the new one. This is a genuine bug fix that the previous implementation had.

---

## 6. `lib/theme-context.tsx`

### Problem
The "read localStorage on mount and call setTheme" pattern is the canonical hydration mismatch dance. The rule wants you to use `useSyncExternalStore`, which is React's built-in primitive for "subscribe to an external mutable source."

### Fix
Convert from `useState` + mount effect to `useSyncExternalStore`. The store is `localStorage` (with `prefers-color-scheme` as the fallback). Toggle becomes a function that writes localStorage and dispatches an event the store subscribes to.

### Replacement code (full file)

```tsx
"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, ReactNode, useCallback } from "react";

type Theme = "light" | "dark";

interface ThemeState {
  theme: Theme;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeState | null>(null);

const STORAGE_KEY = "splitpost-theme";
const THEME_CHANGE_EVENT = "splitpost-theme-change";

function getSnapshot(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY) as Theme | null;
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getServerSnapshot(): Theme {
  return "light";
}

function subscribe(callback: () => void): () => void {
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  const onCustomChange = () => callback();
  const onStorageChange = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  mql.addEventListener("change", callback);
  window.addEventListener("storage", onStorageChange);
  window.addEventListener(THEME_CHANGE_EVENT, onCustomChange);
  return () => {
    mql.removeEventListener("change", callback);
    window.removeEventListener("storage", onStorageChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onCustomChange);
  };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Apply theme class to <html> whenever it changes.
  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme, mounted]);

  const toggle = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEY, next);
    // Dispatch a same-tab event so useSyncExternalStore re-reads. The native
    // `storage` event only fires across tabs, not within the originating tab.
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, [theme]);

  if (!mounted) {
    return <div className="min-h-screen" />;
  }

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
```

### Behavioural difference
- Theme changes in another tab now propagate to this tab (free win, the old version didn't do this).
- The `prefers-color-scheme` media query now reactively updates the theme if the user switches OS dark mode while the tab is open AND no explicit choice is stored. Previously the OS pref was read once at mount.
- The `mounted` gate is preserved so SSR still renders a blank shell, avoiding hydration mismatch.

---

## After all six are applied

Remove the `eslint-disable-next-line` comments at each site (they should already be gone if you replaced the full files, but check sites 1, 2, 4, 5, 6 since those replaced just chunks). Then run:

```bash
npm run lint
```

Should drop from 6 errors to 0. Warnings count should be unchanged from current baseline (or lower, if you also added `argsIgnorePattern: "^_"` to the unused-vars rule per the earlier suggestion).
