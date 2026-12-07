"use client";

import { useSyncExternalStore } from "react";
import { useTheme, type ThemePreference } from "@/components/theme-provider";
import { MonitorIcon, MoonIcon, SunIcon } from "@/components/ui/icons";

const OPTIONS: Array<{ value: ThemePreference; label: string; Icon: typeof SunIcon }> = [
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
  { value: "system", label: "System", Icon: MonitorIcon },
];

const noopSubscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  const isDark = mounted ? resolvedTheme === "dark" : false;
  const next: ThemePreference = isDark ? "light" : "dark";
  const tooltip = mounted
    ? isDark
      ? "Switch to Light mode"
      : "Switch to Dark mode"
    : "Toggle color theme";

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={tooltip}
      title={tooltip}
      className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-muted/50 text-fg-muted transition-all duration-200 hover:border-accent/50 hover:bg-muted hover:text-fg hover:ring-2 hover:ring-accent/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <SunIcon className="h-4 w-4 text-amber-500 transition-all duration-300 rotate-0 scale-100 dark:-rotate-90 dark:scale-0" />
      <MoonIcon className="absolute h-4 w-4 text-indigo-400 transition-all duration-300 rotate-90 scale-0 dark:rotate-0 dark:scale-100" />
    </button>
  );
}

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();

  if (compact) {
    const nextMap: Record<ThemePreference, ThemePreference> = {
      light: "dark",
      dark: "system",
      system: "light",
    };
    const CurrentIcon = OPTIONS.find((o) => o.value === theme)?.Icon ?? SunIcon;
    return (
      <button
        type="button"
        onClick={() => setTheme(nextMap[theme])}
        title={`Theme: ${theme} (click to cycle)`}
        aria-label={`Theme: ${theme}. Click to switch theme.`}
        className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-fg-muted transition-colors hover:bg-muted hover:text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <CurrentIcon className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme preference"
      className="inline-flex rounded-md border border-border bg-muted p-0.5"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(value)}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              active ? "bg-card text-fg shadow-xs" : "text-fg-muted hover:text-fg"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
