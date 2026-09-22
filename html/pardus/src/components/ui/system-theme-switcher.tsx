"use client";

import { useLayoutEffect } from "react";
import { SystemThemeIcon } from "@/components/ui/system-theme-icon";
import { getSystemThemeSnapshot, useSystemTheme } from "@/components/ui/use-system-theme";
import { defaultPalette, isPaletteId, palettes } from "@/lib/palettes";
import {
  isAvailableSystemThemeId,
  systemThemeChangeEvent,
  systemThemes,
  systemThemeStorageKey,
  type SystemThemeId,
} from "@/lib/system-themes";

export type SystemThemeSwitcherMessages = {
  legend: string;
  prompt: string;
  activeLabel: string;
  useLabel: string;
  unavailableLabel: string;
  systems: Record<SystemThemeId, string>;
};

export function applySystemTheme(
  systemTheme: ReturnType<typeof getSystemThemeSnapshot>,
  persist: boolean,
) {
  document.documentElement.dataset.systemTheme = systemTheme;
  const currentPalette = document.documentElement.dataset.palette;
  const palette = isPaletteId(currentPalette) ? currentPalette : defaultPalette;
  const systemThemeColor = systemThemes.find(({ id }) => id === systemTheme)?.themeColor;
  const paletteColor =
    palettes.find(({ id }) => id === palette)?.themeColor ?? palettes[1].themeColor;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", systemThemeColor ?? paletteColor);

  if (persist) {
    try {
      window.localStorage.setItem(systemThemeStorageKey, systemTheme);
    } catch {
      // The system theme still applies for this page view when storage is unavailable.
    }
  }

  window.dispatchEvent(new Event(systemThemeChangeEvent));
}

export function SystemThemeSwitcher({ messages }: { messages: SystemThemeSwitcherMessages }) {
  const activeSystemTheme = useSystemTheme();

  useLayoutEffect(() => {
    let storedSystemTheme: string | null = null;

    try {
      storedSystemTheme = window.localStorage.getItem(systemThemeStorageKey);
      if (storedSystemTheme && !isAvailableSystemThemeId(storedSystemTheme)) {
        window.localStorage.removeItem(systemThemeStorageKey);
      }
    } catch {
      // Storage is optional; the approved Apple default remains available without it.
    }

    applySystemTheme(
      isAvailableSystemThemeId(storedSystemTheme) ? storedSystemTheme : getSystemThemeSnapshot(),
      false,
    );
  }, []);

  return (
    <div
      role="group"
      aria-label={messages.legend}
      className="m-0 flex min-w-max items-center gap-0.5 border-0 p-0"
    >
      <span className="mr-1 inline-flex shrink-0 items-center gap-1.5 px-1 font-mono text-[0.62rem] font-medium tracking-[0.08em] text-[var(--system-chrome-muted)] uppercase">
        {messages.prompt}
        <span aria-hidden="true" className="text-sm leading-none">
          →
        </span>
      </span>
      {systemThemes.map((systemTheme) => {
        const { id, available } = systemTheme;
        const isActive = id === activeSystemTheme;
        const systemName = messages.systems[id];
        const accessibleLabel = isActive
          ? messages.activeLabel.replace("{system}", systemName)
          : available
            ? messages.useLabel.replace("{system}", systemName)
            : messages.unavailableLabel.replace("{system}", systemName);

        if (!available) {
          return (
            <button data-track="pardus.system-theme-switcher.button-1" data-track-item={id}
              key={id}
              type="button"
              disabled
              aria-label={accessibleLabel}
              title={accessibleLabel}
              data-system-theme={id}
              className="relative grid size-11 shrink-0 cursor-not-allowed place-items-center rounded-xl border border-transparent text-[var(--system-chrome-muted)] opacity-65"
            >
              <SystemThemeIcon systemTheme={id} brandColor className="system-theme-icon size-5" />
            </button>
          );
        }

        return (
          <button data-track="pardus.system-theme-switcher.button-2" data-track-item={id}
            key={id}
            type="button"
            aria-label={accessibleLabel}
            aria-pressed={isActive}
            title={accessibleLabel}
            data-system-theme={id}
            onClick={() => applySystemTheme(id, true)}
            className="group/system focus-visible:outline-focus relative grid size-11 shrink-0 place-items-center rounded-xl border border-transparent text-[var(--system-chrome-muted)] transition-colors duration-150 hover:bg-white/55 focus-visible:outline-3 focus-visible:outline-offset-1 aria-pressed:border-[var(--system-theme-accent)] aria-pressed:bg-white/80 aria-pressed:text-[var(--system-chrome-text)] aria-pressed:shadow-[0_2px_7px_rgb(0_0_0/12%)] motion-reduce:transition-none"
          >
            <SystemThemeIcon systemTheme={id} brandColor className="system-theme-icon size-5" />
            {isActive ? (
              <span
                aria-hidden="true"
                className="absolute right-1 bottom-1 size-1.5 rounded-full border border-white bg-[var(--system-theme-accent)]"
              />
            ) : null}
          </button>
        );
      })}
      <span className="sr-only" aria-live="polite">
        {messages.activeLabel.replace("{system}", messages.systems[activeSystemTheme])}
      </span>
    </div>
  );
}
