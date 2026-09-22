export const systemThemes = [
  { id: "apple", available: true, themeColor: null },
  { id: "ubuntu", available: true, themeColor: "#f4f2f0" },
  { id: "windows", available: true, themeColor: null },
] as const;

export type SystemThemeId = (typeof systemThemes)[number]["id"];
export type AvailableSystemThemeId = Extract<
  (typeof systemThemes)[number],
  { available: true }
>["id"];

export const defaultSystemTheme: AvailableSystemThemeId = "apple";
export const systemThemeStorageKey = "pardus.system-theme";
export const systemThemeChangeEvent = "pardus:system-theme-change";

export function isSystemThemeId(value: unknown): value is SystemThemeId {
  return typeof value === "string" && systemThemes.some((systemTheme) => systemTheme.id === value);
}

export function isAvailableSystemThemeId(value: unknown): value is AvailableSystemThemeId {
  return (
    isSystemThemeId(value) &&
    systemThemes.some((systemTheme) => systemTheme.id === value && systemTheme.available)
  );
}

const serializedSystemThemes = JSON.stringify(systemThemes);
const serializedStorageKey = JSON.stringify(systemThemeStorageKey);
const serializedDefaultSystemTheme = JSON.stringify(defaultSystemTheme);

export const systemThemeInitScript = `(() => {
  const systemThemes = ${serializedSystemThemes};
  const fallback = ${serializedDefaultSystemTheme};
  let systemTheme = fallback;

  try {
    const stored = window.localStorage.getItem(${serializedStorageKey});
    if (stored && systemThemes.some(({ id, available }) => id === stored && available)) {
      systemTheme = stored;
    }
  } catch {}

  document.documentElement.dataset.systemTheme = systemTheme;
  const systemThemeColor = systemThemes.find(({ id }) => id === systemTheme)?.themeColor;
  if (systemThemeColor) {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", systemThemeColor);
  }
})();`;
