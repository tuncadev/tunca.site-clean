import type { ReactNode } from "react";
import { WorkspaceBlogRail } from "@/components/layout/workspace-blog-rail";
import { WorkspaceSidebar } from "@/components/layout/workspace-sidebar";
import { WorkspaceToolbar } from "@/components/layout/workspace-toolbar";
import { AppleDesktop } from "@/components/ui/apple-desktop";
import { FinderWindow } from "@/components/ui/finder-window";
import type { LocaleSwitcherMessages } from "@/components/ui/locale-switcher";
import type { PaletteSwitcherMessages } from "@/components/ui/palette-switcher";
import type { SystemThemeSwitcherMessages } from "@/components/ui/system-theme-switcher";
import { SystemWelcome } from "@/components/ui/system-welcome";
import {
  getLocaleSwitcherContent,
  getPaletteSwitcherContent,
  getSiteShellContent,
  getSystemThemeSwitcherContent,
  getSystemWelcomeContent,
  getWorkspaceNavigationContent,
} from "@/content/components";
import { interpolateContent } from "@/content/localization";
import { getPageDefinition, getPageLocaleContent, type WorkspacePageId } from "@/content/pages";
import { routing } from "@/i18n/routing";
import type { AppLocale } from "@/i18n/routing";
import { palettes } from "@/lib/palettes";

type SiteShellProps = {
  activeTab: WorkspacePageId;
  locale: AppLocale;
  children?: ReactNode;
};

export function SiteShell({ activeTab, locale: currentLocale, children }: SiteShellProps) {
  const currentPage = getPageDefinition(activeTab);
  const pageContent = getPageLocaleContent(activeTab, currentLocale).content;
  const shellContent = getSiteShellContent(currentLocale);
  const localeSwitcherContent = getLocaleSwitcherContent(currentLocale);
  const paletteSwitcherContent = getPaletteSwitcherContent(currentLocale);
  const systemThemeSwitcherContent = getSystemThemeSwitcherContent(currentLocale);
  const systemWelcomeContent = getSystemWelcomeContent(currentLocale);
  const workspaceNavigation = getWorkspaceNavigationContent(currentLocale);
  const localeMessages = {
    label: localeSwitcherContent.label,
    switchLabels: Object.fromEntries(
      routing.locales.map((locale) => {
        const language = localeSwitcherContent.languages[locale];

        return [locale, interpolateContent(localeSwitcherContent.switchTo, { language })];
      }),
    ),
  } as LocaleSwitcherMessages;
  const paletteMessages = {
    legend: paletteSwitcherContent.legend,
    palettes: Object.fromEntries(
      palettes.map((palette) => {
        const label = paletteSwitcherContent.palettes[palette.id];

        return [
          palette.id,
          {
            label,
            useLabel: interpolateContent(paletteSwitcherContent.usePalette, { palette: label }),
            activeLabel: interpolateContent(paletteSwitcherContent.activePalette, {
              palette: label,
            }),
          },
        ];
      }),
    ),
  } as PaletteSwitcherMessages;
  const systemThemeMessages = {
    legend: systemThemeSwitcherContent.legend,
    prompt: systemThemeSwitcherContent.prompt,
    activeLabel: systemThemeSwitcherContent.activeLabel,
    useLabel: systemThemeSwitcherContent.useLabel,
    unavailableLabel: systemThemeSwitcherContent.unavailableLabel,
    systems: systemThemeSwitcherContent.systems,
  } as SystemThemeSwitcherMessages;
  const launcherItems = workspaceNavigation.map((item) => ({
    ...item,
    active: item.id === activeTab,
  }));
  const currentNavigationLabel =
    workspaceNavigation.find((item) => item.id === activeTab)?.label ?? pageContent.title;
  const contentHeadingId =
    activeTab === "home"
      ? "homepage-hero-title"
      : activeTab === "work"
        ? "case-study-index-title"
        : `workspace-${activeTab}-title`;
  const windowId =
    activeTab === "home"
      ? "homepage-hero"
      : activeTab === "work"
        ? "homepage-case-studies"
        : `workspace-${activeTab}`;

  return (
    <>
      <SystemWelcome
        currentLocale={currentLocale}
        href={currentPage.route}
        localeMessages={localeMessages}
        paletteMessages={paletteMessages}
        messages={systemWelcomeContent}
      />
      <a data-track="pardus.site-shell.link-1"
        href="#page-content"
        className="bg-foreground text-background focus-visible:outline-focus fixed top-3 left-3 z-50 -translate-y-20 rounded-md px-4 py-3 font-sans text-sm font-semibold transition-transform focus:translate-y-0 focus-visible:outline-3 focus-visible:outline-offset-3 motion-reduce:transition-none"
      >
        {shellContent.skipLink}
      </a>

      <AppleDesktop
        key={activeTab}
        messages={shellContent.appleDesktop}
        ubuntuTopPanelMessages={shellContent.ubuntuTopPanel}
        launcherItems={launcherItems}
      >
        <main
          id="page-content"
          tabIndex={-1}
          className="desktop-workspace flex min-h-[calc(100dvh-1rem)] w-full flex-col gap-3 pb-24 transition-colors duration-150 motion-reduce:transition-none"
        >
          <h1 className="sr-only">{pageContent.title}</h1>
          <p className="sr-only">{pageContent.description}</p>

          <WorkspaceToolbar
            activePage={activeTab}
            currentLocale={currentLocale}
            localeMessages={localeMessages}
            paletteMessages={paletteMessages}
            systemThemeMessages={systemThemeMessages}
          />

          <div className="workspace-content relative isolate flex min-h-[32rem] flex-1 transition-colors duration-150 motion-reduce:transition-none">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-[image:var(--workspace-background)]"
            />
            <div aria-hidden="true" className="brand-watermark pointer-events-none absolute -z-10">
              <span className="brand-watermark-image block size-full" />
            </div>
            <div
              data-page-sections
              className="gap-section relative z-10 flex min-w-0 flex-1 flex-col p-3 sm:p-6 lg:p-8"
            >
              <section id="workspace-section" tabIndex={-1} aria-labelledby={contentHeadingId}>
                <FinderWindow
                  pageId={activeTab}
                  windowId={windowId}
                  title={pageContent.title}
                  sidebar={
                    <WorkspaceSidebar
                      activePage={activeTab}
                      items={workspaceNavigation}
                      label={shellContent.pageMenu}
                    />
                  }
                  inspector={<WorkspaceBlogRail locale={currentLocale} />}
                  footer={
                    <>
                      <span>{pageContent.kicker}</span>
                      <span>{currentNavigationLabel}</span>
                    </>
                  }
                >
                  {children ?? (
                    <div className="flex min-h-[24rem] items-center px-6 py-14 sm:px-12">
                      <div className="max-w-2xl">
                        <p className="text-accent font-mono text-xs font-medium tracking-[0.1em] uppercase">
                          {pageContent.kicker}
                        </p>
                        <h2
                          id={`workspace-${activeTab}-title`}
                          className="font-display mt-3 text-[clamp(2.5rem,7vw,5rem)] leading-none font-semibold tracking-[-0.04em]"
                        >
                          {pageContent.title}
                        </h2>
                        <p className="text-muted mt-5 max-w-xl text-base leading-7">
                          {pageContent.description}
                        </p>
                      </div>
                    </div>
                  )}
                </FinderWindow>
              </section>
            </div>
          </div>
        </main>
      </AppleDesktop>
    </>
  );
}
