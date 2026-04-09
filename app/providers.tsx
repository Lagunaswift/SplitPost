"use client";

import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider, useTheme } from "@/lib/theme-context";
import { CommandPaletteProvider } from "@/lib/command-palette-context";
import { Toaster } from "sonner";

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster position="bottom-right" theme={theme} />;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CommandPaletteProvider>
          {children}
        </CommandPaletteProvider>
        <ThemedToaster />
      </AuthProvider>
    </ThemeProvider>
  );
}
