import aboutPageJson from "@/content/components/about-page.json";
import approachPageJson from "@/content/components/approach-page.json";
import capabilitiesPageJson from "@/content/components/capabilities-page.json";
import contactPageJson from "@/content/components/contact-page.json";
import homepageCaseStudiesJson from "@/content/components/homepage-case-studies.json";
import homepageHeroJson from "@/content/components/homepage-hero.json";
import independentWorkPageJson from "@/content/components/independent-work-page.json";
import insightsPageJson from "@/content/components/insights-page.json";
import localeSwitcherJson from "@/content/components/locale-switcher.json";
import paletteSwitcherJson from "@/content/components/palette-switcher.json";
import siteShellJson from "@/content/components/site-shell.json";
import systemThemeSwitcherJson from "@/content/components/system-theme-switcher.json";
import systemWelcomeJson from "@/content/components/system-welcome.json";
import workspaceBlogRailJson from "@/content/components/workspace-blog-rail.json";
import workspaceNavigationJson from "@/content/components/workspace-navigation.json";
import { getLocalizedContent, type LocalizedContent } from "@/content/localization";
import { getPageDefinition, type WorkspacePageId } from "@/content/pages";
import type { AppLocale } from "@/i18n/routing";
import type { CaseStudyCategoryId } from "@/lib/cases/types";
import type { PaletteId } from "@/lib/palettes";
import type { SystemThemeId } from "@/lib/system-themes";

type LocalizedDefinition<T> = {
  id: string;
  locales: LocalizedContent<T>;
};

type LabeledValue = {
  label: string;
  value: string;
};

export type AboutPageContent = {
  windowTitle: string;
  eyebrow: string;
  title: string;
  intro: string[];
  facts: Record<string, LabeledValue>;
  languagesTitle: string;
  languages: Record<string, LabeledValue>;
  scopeTitle: string;
  scope: Record<string, string>;
  interestsTitle: string;
  interests: Record<string, string>;
};

type AboutPageDefinition = LocalizedDefinition<AboutPageContent> & {
  data: {
    factOrder: string[];
    languageOrder: string[];
    scopeOrder: string[];
    interestOrder: string[];
  };
};

export type CapabilitiesPageContent = {
  windowTitle: string;
  eyebrow: string;
  title: string;
  description: string;
  areas: Array<{
    id: string;
    title: string;
    description: string;
    highlights: string[];
  }>;
};

export type ApproachPageContent = {
  windowTitle: string;
  eyebrow: string;
  title: string;
  description: string;
  phases: Array<{
    id: string;
    title: string;
    description: string;
    outputs: string[];
  }>;
  principlesTitle: string;
  principles: string[];
};

export type ContactPageContent = {
  windowTitle: string;
  eyebrow: string;
  title: string;
  description: string;
  channelLabel: string;
  channelTitle: string;
  channelDescription: string;
  location: string;
  fitTitle: string;
  engagements: Array<{ title: string; description: string }>;
  briefTitle: string;
  briefDescription: string;
  briefItems: string[];
  closingNote: string;
};

export type IndependentWorkPageContent = {
  windowTitle: string;
  eyebrow: string;
  title: string;
  description: string;
  note: string;
  stackLabel: string;
  groups: Record<string, { label: string }>;
  items: Record<string, { title: string; summary: string; stack: string }>;
};

type IndependentWorkPageDefinition = LocalizedDefinition<IndependentWorkPageContent> & {
  data: {
    groupOrder: string[];
    groups: Record<string, { itemIds: string[] }>;
  };
};

export type InsightsPageContent = {
  windowTitle: string;
  eyebrow: string;
  title: string;
  description: string;
  note: string;
  posts: Record<string, { topic: string; title: string; excerpt: string; status: string }>;
};

type InsightsPageDefinition = LocalizedDefinition<InsightsPageContent> & {
  data: { postOrder: string[] };
};

export type SiteShellContent = {
  skipLink: string;
  pageMenu: string;
  ubuntuTopPanel: {
    activities: string;
    fileManagerName: string;
  };
  appleDesktop: {
    dockLabel: string;
    ubuntuLauncherLabel: string;
    windowsTaskbarLabel: string;
    launcherShortcuts: string;
    windowsStart: string;
    openFolderMenu: string;
    closeFolder: string;
    openFolder: string;
    folderClosed: string;
    folderOpened: string;
    minimizeFinder: string;
    maximizeFolder: string;
    restoreFolderSize: string;
    restoreFinder: string;
    restoreFiles: string;
    restoreExplorer: string;
    finderMinimized: string;
    filesMinimized: string;
    explorerMinimized: string;
    finderRestored: string;
    filesRestored: string;
    explorerRestored: string;
    minimizedFinderWindows: string;
    minimizedFilesWindows: string;
    minimizedExplorerWindows: string;
  };
};

export type LocaleSwitcherContent = {
  label: string;
  switchTo: string;
  languages: Record<AppLocale, string>;
};

export type PaletteSwitcherContent = {
  legend: string;
  usePalette: string;
  activePalette: string;
  palettes: Record<PaletteId, string>;
};

export type SystemThemeSwitcherContent = {
  legend: string;
  prompt: string;
  activeLabel: string;
  useLabel: string;
  unavailableLabel: string;
  systems: Record<SystemThemeId, string>;
};

export type SystemWelcomeContent = {
  eyebrow: string;
  dialogTitle: string;
  titleBefore: string;
  titleAfter: string;
  description: string;
  settingsLabel: string;
  rememberNote: string;
  chooseLabel: string;
  unavailableLabel: string;
  comingSoon: string;
  systems: Record<SystemThemeId, string>;
};

export type HomepageHeroFactId =
  | "locatedAt"
  | "latestPositions"
  | "overallExperience"
  | "favoriteStack"
  | "coreStack"
  | "aiOfChoice"
  | "passion";

export type WorkspaceNavigationContent = {
  labels: Record<WorkspacePageId, string>;
};

export type WorkspaceBlogRailContent = {
  eyebrow: string;
  title: string;
  description: string;
  posts: Array<{
    label: string;
    title: string;
    excerpt: string;
    status: string;
  }>;
};

export type WorkspaceNavigationItem = {
  id: WorkspacePageId;
  icon: string;
  label: string;
  href: ReturnType<typeof getPageDefinition>["route"];
};

type WorkspaceNavigationDefinition = LocalizedDefinition<WorkspaceNavigationContent> & {
  data: {
    items: Array<{ pageId: WorkspacePageId; icon: string }>;
  };
};

export type HomepageHeroContent = {
  windowTitle: string;
  eyebrow: string;
  titleLead: string;
  titleAccent: string;
  story: {
    carouselLabel: string;
    continueReading: string;
    restart: string;
    previous: string;
    position: string;
    slideLabel: string;
    slides: string[];
  };
  primaryAction: string;
  secondaryAction: string;
  taxonomy: string[];
  facts: Record<HomepageHeroFactId, { label: string; value: string }>;
};

type HomepageHeroDefinition = LocalizedDefinition<HomepageHeroContent> & {
  data: {
    actions: {
      primary: { pageId: WorkspacePageId };
      secondary: { pageId: WorkspacePageId };
    };
    factOrder: HomepageHeroFactId[];
    nonTranslatableFacts: HomepageHeroFactId[];
  };
};

export type HomepageCaseStudyCategoryId = CaseStudyCategoryId;
export type HomepageCaseStudyId = string;

export type HomepageCaseStudiesContent = {
  windowTitle: string;
  eyebrow: string;
  title: string;
  description: string;
  tabsLabel: string;
  carouselLabel: string;
  previous: string;
  next: string;
  slideStatus: string;
  slideLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  categories: Record<HomepageCaseStudyCategoryId, string>;
};

type HomepageCaseStudiesDefinition = LocalizedDefinition<HomepageCaseStudiesContent> & {
  data: {
    categories: Array<{ id: HomepageCaseStudyCategoryId }>;
  };
};

const siteShellDefinition = siteShellJson as LocalizedDefinition<SiteShellContent>;
const aboutPageDefinition = aboutPageJson as AboutPageDefinition;
const capabilitiesPageDefinition =
  capabilitiesPageJson as LocalizedDefinition<CapabilitiesPageContent>;
const approachPageDefinition = approachPageJson as LocalizedDefinition<ApproachPageContent>;
const contactPageDefinition = contactPageJson as LocalizedDefinition<ContactPageContent>;
const independentWorkPageDefinition = independentWorkPageJson as IndependentWorkPageDefinition;
const insightsPageDefinition = insightsPageJson as InsightsPageDefinition;
const localeSwitcherDefinition = localeSwitcherJson as LocalizedDefinition<LocaleSwitcherContent>;
const paletteSwitcherDefinition =
  paletteSwitcherJson as LocalizedDefinition<PaletteSwitcherContent>;
const systemThemeSwitcherDefinition =
  systemThemeSwitcherJson as LocalizedDefinition<SystemThemeSwitcherContent>;
const systemWelcomeDefinition = systemWelcomeJson as LocalizedDefinition<SystemWelcomeContent>;
const workspaceBlogRailDefinition =
  workspaceBlogRailJson as LocalizedDefinition<WorkspaceBlogRailContent>;
const workspaceNavigationDefinition = workspaceNavigationJson as WorkspaceNavigationDefinition;
const homepageHeroDefinition = homepageHeroJson as HomepageHeroDefinition;
const homepageCaseStudiesDefinition = homepageCaseStudiesJson as HomepageCaseStudiesDefinition;

export function getSiteShellContent(locale: AppLocale) {
  return getLocalizedContent(siteShellDefinition.locales, locale);
}

export function getAboutPageContent(locale: AppLocale) {
  return {
    content: getLocalizedContent(aboutPageDefinition.locales, locale),
    data: aboutPageDefinition.data,
  };
}

export function getCapabilitiesPageContent(locale: AppLocale) {
  return getLocalizedContent(capabilitiesPageDefinition.locales, locale);
}

export function getApproachPageContent(locale: AppLocale) {
  return getLocalizedContent(approachPageDefinition.locales, locale);
}

export function getContactPageContent(locale: AppLocale) {
  return getLocalizedContent(contactPageDefinition.locales, locale);
}

export function getIndependentWorkPageContent(locale: AppLocale) {
  return {
    content: getLocalizedContent(independentWorkPageDefinition.locales, locale),
    data: independentWorkPageDefinition.data,
  };
}

export function getInsightsPageContent(locale: AppLocale) {
  return {
    content: getLocalizedContent(insightsPageDefinition.locales, locale),
    data: insightsPageDefinition.data,
  };
}

export function getLocaleSwitcherContent(locale: AppLocale) {
  return getLocalizedContent(localeSwitcherDefinition.locales, locale);
}

export function getPaletteSwitcherContent(locale: AppLocale) {
  return getLocalizedContent(paletteSwitcherDefinition.locales, locale);
}

export function getSystemThemeSwitcherContent(locale: AppLocale) {
  return getLocalizedContent(systemThemeSwitcherDefinition.locales, locale);
}

export function getSystemWelcomeContent(locale: AppLocale) {
  return getLocalizedContent(systemWelcomeDefinition.locales, locale);
}

export function getWorkspaceBlogRailContent(locale: AppLocale) {
  return getLocalizedContent(workspaceBlogRailDefinition.locales, locale);
}

export function getWorkspaceNavigationContent(locale: AppLocale) {
  const content = getLocalizedContent(workspaceNavigationDefinition.locales, locale);

  return workspaceNavigationDefinition.data.items.map(({ pageId, icon }) => ({
    id: pageId,
    icon,
    label: content.labels[pageId],
    href: getPageDefinition(pageId).route,
  }));
}

export function getWorkspaceNavigationPageIds() {
  return workspaceNavigationDefinition.data.items.map(({ pageId }) => pageId);
}

export function getHomepageHeroContent(locale: AppLocale) {
  return {
    content: getLocalizedContent(homepageHeroDefinition.locales, locale),
    data: homepageHeroDefinition.data,
  };
}

export function getHomepageCaseStudiesContent(locale: AppLocale) {
  return {
    content: getLocalizedContent(homepageCaseStudiesDefinition.locales, locale),
    data: homepageCaseStudiesDefinition.data,
  };
}
