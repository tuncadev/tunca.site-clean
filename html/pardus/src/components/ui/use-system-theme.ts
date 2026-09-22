"use client";

import { useSyncExternalStore } from "react";
import {
  defaultSystemTheme,
  isAvailableSystemThemeId,
  systemThemeChangeEvent,
  systemThemeStorageKey,
  type AvailableSystemThemeId,
} from "@/lib/system-themes";

function getSystemThemeSnapshot(): AvailableSystemThemeId {
  const currentSystemTheme = document.documentElement.dataset.systemTheme;

  return isAvailableSystemThemeId(currentSystemTheme) ? currentSystemTheme : defaultSystemTheme;
}

function getServerSystemThemeSnapshot(): AvailableSystemThemeId {
  return defaultSystemTheme;
}

function subscribeToSystemTheme(onStoreChange: () => void) {
  const handleSystemThemeChange = () => onStoreChange();
  const handleStorage = (event: StorageEvent) => {
    if (event.key === systemThemeStorageKey) onStoreChange();
  };

  window.addEventListener(systemThemeChangeEvent, handleSystemThemeChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(systemThemeChangeEvent, handleSystemThemeChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function useSystemTheme() {
  return useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemThemeSnapshot,
    getServerSystemThemeSnapshot,
  );
}

export { getSystemThemeSnapshot };
