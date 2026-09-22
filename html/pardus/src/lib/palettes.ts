export const palettes = [
  { id: "night", label: "Night", themeColor: "#070a0e" },
  { id: "atelier", label: "Atelier", themeColor: "#0c1016" },
  { id: "paper", label: "Paper", themeColor: "#e8ecef" },
  { id: "amber", label: "Amber", themeColor: "#0d0c09" },
  { id: "slate", label: "Slate", themeColor: "#0b1015" },
] as const;

export type PaletteId = (typeof palettes)[number]["id"];

export const paletteIds = palettes.map(({ id }) => id) as PaletteId[];
export const defaultPalette: PaletteId = "atelier";
export const paletteStorageKey = "pardus.palette";
export const paletteChangeEvent = "pardus:palette-change";

export function isPaletteId(value: unknown): value is PaletteId {
  return typeof value === "string" && paletteIds.includes(value as PaletteId);
}

const serializedPalettes = JSON.stringify(palettes);
const serializedStorageKey = JSON.stringify(paletteStorageKey);
const serializedDefaultPalette = JSON.stringify(defaultPalette);

export const paletteInitScript = `(() => {
  const palettes = ${serializedPalettes};
  const fallback = ${serializedDefaultPalette};
  let palette = fallback;

  try {
    const stored = window.localStorage.getItem(${serializedStorageKey});
    if (stored && palettes.some(({ id }) => id === stored)) palette = stored;
  } catch {}

  document.documentElement.dataset.palette = palette;
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    "content",
    palettes.find(({ id }) => id === palette)?.themeColor ?? palettes[1].themeColor,
  );
})();`;
