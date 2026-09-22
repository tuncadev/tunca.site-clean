import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { SiteShell } from "@/components/layout/site-shell";
import { HomepageCaseStudies } from "@/components/sections/homepage-case-studies";
import { getPageDefinition, getPageLocaleContent } from "@/content/pages";
import { getLocalizedAlternates } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type WorkPageProps = {
  params: Promise<{ locale: string }>;
};

export const dynamic = "force-static";

export async function generateMetadata({ params }: WorkPageProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) notFound();

  const page = getPageDefinition("work");
  const metadata = getPageLocaleContent("work", locale).metadata;

  return {
    title: metadata.title,
    description: metadata.description,
    openGraph: { title: metadata.title, description: metadata.description, url: getLocalizedAlternates(page.route, locale).canonical, type: "website" as const },
    twitter: { card: "summary" as const, title: metadata.title, description: metadata.description },
    robots: { index: true, follow: true },
    alternates: getLocalizedAlternates(page.route, locale),
  };
}

export default async function WorkPage({ params }: WorkPageProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    <SiteShell activeTab="work" locale={locale}>
      <HomepageCaseStudies locale={locale} />
    </SiteShell>
  );
}
