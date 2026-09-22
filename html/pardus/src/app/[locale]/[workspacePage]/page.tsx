import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { SiteShell } from "@/components/layout/site-shell";
import { WorkspacePageContent } from "@/components/sections/workspace-page-content";
import {
  additionalWorkspacePageIds,
  getPageDefinition,
  getPageLocaleContent,
  isAdditionalWorkspacePageId,
} from "@/content/pages";
import { getLocalizedAlternates } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type AdditionalWorkspacePageProps = {
  params: Promise<{ locale: string; workspacePage: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return additionalWorkspacePageIds.map((workspacePage) => ({ workspacePage }));
}

export async function generateMetadata({ params }: AdditionalWorkspacePageProps) {
  const { locale, workspacePage } = await params;

  if (!hasLocale(routing.locales, locale)) notFound();
  if (!isAdditionalWorkspacePageId(workspacePage)) notFound();

  const page = getPageDefinition(workspacePage);
  const metadata = getPageLocaleContent(workspacePage, locale).metadata;

  return {
    title: metadata.title,
    description: metadata.description,
    openGraph: { title: metadata.title, description: metadata.description, url: getLocalizedAlternates(page.route, locale).canonical, type: "website" as const },
    twitter: { card: "summary" as const, title: metadata.title, description: metadata.description },
    robots: { index: workspacePage !== "insights", follow: true },
    alternates: getLocalizedAlternates(page.route, locale),
  };
}

export default async function AdditionalWorkspacePage({ params }: AdditionalWorkspacePageProps) {
  const { locale, workspacePage } = await params;

  if (!hasLocale(routing.locales, locale)) notFound();
  if (!isAdditionalWorkspacePageId(workspacePage)) notFound();

  return (
    <SiteShell activeTab={workspacePage} locale={locale}>
      <WorkspacePageContent locale={locale} pageId={workspacePage} />
    </SiteShell>
  );
}
