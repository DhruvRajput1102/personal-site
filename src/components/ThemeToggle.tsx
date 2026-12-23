"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeToggle({ overBanner = false }: { overBanner?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const bannerClass = overBanner ? "liquid-glass-banner" : "";

  if (!mounted) {
    return (
      <button
        type="button"
        aria-label="Toggle color theme"
        className={`liquid-glass m3-ease inline-flex h-9 w-9 items-center justify-center rounded-full ${bannerClass}`}
        style={{ color: "var(--ink)" }}
      >
        <span className="h-4 w-4" />
      </button>
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`liquid-glass m3-ease inline-flex h-9 w-9 items-center justify-center rounded-full ${bannerClass}`}
      style={overBanner ? undefined : { color: "var(--ink)" }}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
