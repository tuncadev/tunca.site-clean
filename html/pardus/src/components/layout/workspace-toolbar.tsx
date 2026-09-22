import { LocaleSwitcher, type LocaleSwitcherMessages } from "@/components/ui/locale-switcher";
import { PaletteSwitcher, type PaletteSwitcherMessages } from "@/components/ui/palette-switcher";
import {
  SystemThemeSwitcher,
  type SystemThemeSwitcherMessages,
} from "@/components/ui/system-theme-switcher";
import { getPageDefinition, type WorkspacePageId } from "@/content/pages";
import { siteConfig } from "@/content/site";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

type WorkspaceToolbarProps = {
  activePage: WorkspacePageId;
  currentLocale: AppLocale;
  localeMessages: LocaleSwitcherMessages;
  paletteMessages: PaletteSwitcherMessages;
  systemThemeMessages: SystemThemeSwitcherMessages;
};

export function WorkspaceToolbar({
  activePage,
  currentLocale,
  localeMessages,
  paletteMessages,
  systemThemeMessages,
}: WorkspaceToolbarProps) {
  const currentPage = getPageDefinition(activePage);

  return (
    <header
      data-workspace-toolbar
      className="workspace-switch-toolbar border-line-strong shadow-finder flex min-w-0 flex-col gap-2 rounded-xl border bg-[color-mix(in_srgb,var(--system-chrome)_82%,transparent)] px-3 py-2 text-[var(--system-chrome-text)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:px-4"
    >
      <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-start">
        <Link data-track="pardus.workspace-toolbar.link-1"
          href="/"
          translate="no"
          aria-label={siteConfig.brandName}
          className="focus-visible:outline-focus inline-flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-3 focus-visible:outline-offset-2"
        >
          <img
            src="/pardus/assets/images/tunca-tech-logo.webp"
            alt="Tunca Tech — Technology Solutions"
            className="h-10 w-36 shrink-0 object-contain object-left"
          />
        </Link>
        <LocaleSwitcher
          currentLocale={currentLocale}
          href={currentPage.route}
          messages={localeMessages}
        />
      </div>

      <a data-track="pardus.workspace-toolbar.link-2" href="/simple/" className="workspace-simplicity-link">
        Take me back to simplicity
      </a>

      <div className="workspace-appearance-controls -mx-1 flex min-w-0 items-center justify-end gap-1 overflow-x-auto px-1 pb-1 sm:mx-0 sm:overflow-visible sm:pb-0">
        <SystemThemeSwitcher messages={systemThemeMessages} />
        <span className="mx-1 h-7 w-px shrink-0 bg-black/15" aria-hidden="true" />
        <PaletteSwitcher messages={paletteMessages} />
      </div>
    </header>
  );
}
