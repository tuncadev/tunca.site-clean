import { getPathname } from "@/i18n/navigation";
import { localeLanguageTags, routing, type AppLocale } from "@/i18n/routing";

export type AppPathname = keyof typeof routing.pathnames;

export function getLocalizedAlternates(pathname: AppPathname, locale: AppLocale) {
  return {
    canonical: "https://www.tunca.site/pardus" + getPathname({ locale, href: pathname }).replace(/\/$/, "") + "/",
    languages: {
      ...Object.fromEntries(
        routing.locales.map((language) => [
          localeLanguageTags[language],
          "https://www.tunca.site/pardus" + getPathname({ locale: language, href: pathname }).replace(/\/$/, "") + "/",
        ]),
      ),
      "x-default": "https://www.tunca.site/pardus/en" + (pathname === "/" ? "/" : pathname + "/"),
    },
  };
}
