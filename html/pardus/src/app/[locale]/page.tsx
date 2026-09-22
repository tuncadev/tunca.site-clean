import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { SiteShell } from "@/components/layout/site-shell";
import { HomepageHero } from "@/components/sections/homepage-hero";
import { routing } from "@/i18n/routing";

type HomePageProps = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    <SiteShell activeTab="home" locale={locale}>
      <HomepageHero locale={locale} />
    </SiteShell>
  );
}
