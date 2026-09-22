import type { AppPathname } from "@/i18n/metadata";
import { getPathname } from "@/i18n/navigation";
import { localeLanguageTags, routing, type AppLocale } from "@/i18n/routing";

export type LocaleSwitcherMessages = {
  label: string;
  switchLabels: Record<AppLocale, string>;
};

type LocaleSwitcherProps = {
  currentLocale: AppLocale;
  href: AppPathname;
  messages: LocaleSwitcherMessages;
};

function LocaleFlag({ locale }: { locale: AppLocale }) {
  if (locale === "en") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="size-6 rounded-full"
        aria-hidden="true"
        data-locale-flag={locale}
      >
        <rect width="24" height="24" fill="#012169" />
        <path d="M-2 1 26 23M26 1-2 23" stroke="#fff" strokeWidth="5" />
        <path d="M-2 1 26 23M26 1-2 23" stroke="#c8102e" strokeWidth="2" />
        <path d="M12 0v24M0 12h24" stroke="#fff" strokeWidth="7" />
        <path d="M12 0v24M0 12h24" stroke="#c8102e" strokeWidth="4" />
      </svg>
    );
  }

  if (locale === "uk") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="size-6 rounded-full"
        aria-hidden="true"
        data-locale-flag={locale}
      >
        <rect width="24" height="12" fill="#0057b7" />
        <rect y="12" width="24" height="12" fill="#ffd700" />
      </svg>
    );
  }

  if (locale === "tr") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="size-6 rounded-full"
        aria-hidden="true"
        data-locale-flag={locale}
      >
        <rect width="24" height="24" fill="#e30a17" />
        <circle cx="10" cy="12" r="6" fill="#fff" />
        <circle cx="12.25" cy="10.8" r="5" fill="#e30a17" />
        <path
          d="m16.2 8.9.75 2.05 2.18.08-1.72 1.34.6 2.1-1.81-1.22-1.81 1.22.6-2.1-1.72-1.34 2.18-.08Z"
          fill="#fff"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true" data-locale-flag={locale}>
      <circle cx="12" cy="12" r="9" fill="#fff" />
      <path d="M3 12a9 9 0 0 1 18 0" fill="none" stroke="#ffd700" strokeWidth="2" />
      <path d="M21 12a9 9 0 0 1-18 0" fill="none" stroke="#0057b7" strokeWidth="2" />
    </svg>
  );
}

export function LocaleSwitcher({ currentLocale, href, messages }: LocaleSwitcherProps) {
  return (
    <nav className="flex items-center gap-0.5" aria-label={messages.label}>
      {routing.locales
        .filter((locale) => locale !== currentLocale)
        .map((locale) => {
          // Native anchors do not receive Next Link's automatic basePath prefix.
          const localizedHref = `/pardus${getPathname({ href, locale })}`.replace(/\/?$/, "/");

          return (
            <a data-track="pardus.locale-switcher.link-1" data-track-item={locale}
              key={locale}
              href={localizedHref}
              hrefLang={localeLanguageTags[locale]}
              aria-label={messages.switchLabels[locale]}
              title={messages.switchLabels[locale]}
              className="focus-visible:outline-focus grid size-11 place-items-center rounded-xl border border-transparent transition-colors duration-150 hover:border-black/10 hover:bg-white/60 focus-visible:outline-3 focus-visible:outline-offset-1 motion-reduce:transition-none"
            >
              <LocaleFlag locale={locale} />
            </a>
          );
        })}
    </nav>
  );
}
