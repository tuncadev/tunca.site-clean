"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import {
  defaultPalette,
  isPaletteId,
  paletteChangeEvent,
  palettes,
  paletteStorageKey,
  type PaletteId,
} from "@/lib/palettes";
import { isAvailableSystemThemeId, systemThemes } from "@/lib/system-themes";

export type PaletteSwitcherMessages = {
  legend: string;
  palettes: Record<
    PaletteId,
    {
      label: string;
      useLabel: string;
      activeLabel: string;
    }
  >;
};

function getPaletteSnapshot(): PaletteId {
  const currentPalette = document.documentElement.dataset.palette;

  return isPaletteId(currentPalette) ? currentPalette : defaultPalette;
}

function getServerPaletteSnapshot(): PaletteId {
  return defaultPalette;
}

function subscribeToPalette(onStoreChange: () => void) {
  const handlePaletteChange = () => onStoreChange();
  const handleStorage = (event: StorageEvent) => {
    if (event.key === paletteStorageKey) onStoreChange();
  };

  window.addEventListener(paletteChangeEvent, handlePaletteChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(paletteChangeEvent, handlePaletteChange);
    window.removeEventListener("storage", handleStorage);
  };
}

function applyPalette(palette: PaletteId, persist: boolean) {
  document.documentElement.dataset.palette = palette;
  const currentSystemTheme = document.documentElement.dataset.systemTheme;
  const systemThemeColor = isAvailableSystemThemeId(currentSystemTheme)
    ? systemThemes.find(({ id }) => id === currentSystemTheme)?.themeColor
    : null;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      "content",
      systemThemeColor ??
        palettes.find(({ id }) => id === palette)?.themeColor ??
        palettes[1].themeColor,
    );

  if (persist) {
    try {
      window.localStorage.setItem(paletteStorageKey, palette);
    } catch {
      // The palette still applies for this page view when storage is unavailable.
    }
  }

  window.dispatchEvent(new Event(paletteChangeEvent));
}

export function PaletteSwitcher({ messages }: { messages: PaletteSwitcherMessages }) {
  const activePalette = useSyncExternalStore(
    subscribeToPalette,
    getPaletteSnapshot,
    getServerPaletteSnapshot,
  );

  useLayoutEffect(() => {
    let storedPalette: string | null = null;

    try {
      storedPalette = window.localStorage.getItem(paletteStorageKey);
      if (storedPalette && !isPaletteId(storedPalette)) {
        window.localStorage.removeItem(paletteStorageKey);
      }
    } catch {
      // Storage is optional; the approved default remains available without it.
    }

    applyPalette(isPaletteId(storedPalette) ? storedPalette : getPaletteSnapshot(), false);
  }, []);

  return (
    <fieldset className="m-0 flex min-w-max items-center gap-0.5 border-0 p-0">
      <legend className="sr-only">{messages.legend}</legend>
      {palettes.map((palette) => {
        const isActive = activePalette === palette.id;
        const paletteMessages = messages.palettes[palette.id];

        return (
          <button data-track="pardus.palette-switcher.button-1" data-track-item={palette.id}
            key={palette.id}
            type="button"
            className="group focus-visible:outline-focus grid size-11 shrink-0 place-items-center rounded-xl border border-transparent bg-white/25 transition-colors duration-150 hover:bg-white/60 focus-visible:outline-3 focus-visible:outline-offset-1 aria-pressed:border-[#0a84ff] aria-pressed:bg-white/80"
            aria-label={paletteMessages.useLabel}
            aria-pressed={isActive}
            title={paletteMessages.label}
            onClick={() => applyPalette(palette.id, true)}
          >
            <span
              aria-hidden="true"
              data-palette-swatch={palette.id}
              className="size-5 rounded-full border border-black/25 bg-[var(--palette-swatch)] transition-transform duration-150 group-aria-pressed:scale-75 group-aria-pressed:ring-2 group-aria-pressed:ring-[#0a84ff] group-aria-pressed:ring-offset-2 group-aria-pressed:ring-offset-white/80"
            />
          </button>
        );
      })}
      <span className="sr-only" aria-live="polite">
        {messages.palettes[activePalette].activeLabel}
      </span>
    </fieldset>
  );
}
