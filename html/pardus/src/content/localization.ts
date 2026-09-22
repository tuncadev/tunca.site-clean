import type { AppLocale } from "@/i18n/routing";

export type LocalizedContent<T> = Record<AppLocale, T>;

export function getLocalizedContent<T>(content: LocalizedContent<T>, locale: AppLocale): T {
  return content[locale];
}

export function interpolateContent(
  pattern: string,
  values: Record<string, string | number>,
): string {
  return pattern.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, (placeholder, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : placeholder,
  );
}
