import { getPathname } from "@/i18n/navigation";
import { localeLanguageTags, routing, type AppLocale } from "@/i18n/routing";

export type AppPathname = keyof typeof routing.pathnames;

export function getLocalizedAlternates(pathname: AppPathname, locale: AppLocale) {
  return {
    canonical: getPathname({ locale, href: pathname }),
    languages: {
      ...Object.fromEntries(
        routing.locales.map((language) => [
          localeLanguageTags[language],
          getPathname({ locale: language, href: pathname }),
        ]),
      ),
      "x-default": pathname,
    },
  };
}
