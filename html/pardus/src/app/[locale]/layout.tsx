import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { fontVariables } from "@/app/fonts";
import { WorkspaceRenderGuard } from "@/components/ui/workspace-render-guard";
import { WorkspaceFoldersProvider } from "@/components/ui/workspace-folders-provider";
import { getWorkspaceNavigationPageIds } from "@/content/components";
import { getPageLocaleContent } from "@/content/pages";
import { siteConfig } from "@/content/site";
import { getLocalizedAlternates } from "@/i18n/metadata";
import { localeLanguageTags, routing } from "@/i18n/routing";
import { defaultPalette, paletteInitScript } from "@/lib/palettes";
import { defaultSystemTheme, systemThemeInitScript } from "@/lib/system-themes";
import { systemWelcomeInitScript } from "@/lib/system-welcome";
import "@/app/globals.css";

const workspaceBootstrapInitScript = `${paletteInitScript}
${systemThemeInitScript}
${systemWelcomeInitScript}
document.documentElement.dataset.workspaceReady = "ready";`;

type LocaleLayoutProps = Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleLayoutProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) notFound();

  const metadata = getPageLocaleContent("home", locale).metadata;

  return {
    metadataBase: new URL("https://www.tunca.site"),
    title: {
      default: metadata.title,
      template: `%s · ${siteConfig.brandName}`,
    },
    description: metadata.description,
    robots: { index: true, follow: true },
    openGraph: { title: metadata.title, description: metadata.description, url: getLocalizedAlternates("/", locale).canonical, type: "website", siteName: siteConfig.brandName, locale: localeLanguageTags[locale] },
    twitter: { card: "summary", title: metadata.title, description: metadata.description },
    alternates: getLocalizedAlternates("/", locale),
  };
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);
  const workspaceNavigationPageIds = getWorkspaceNavigationPageIds();

  return (
    <html
      lang={localeLanguageTags[locale]}
      className={fontVariables}
      data-palette={defaultPalette}
      data-system-theme={defaultSystemTheme}
      data-system-welcome="pending"
      data-workspace-hydrated="pending"
      data-workspace-ready="pending"
      suppressHydrationWarning
    >
      <head>
        <script src="/tracking.js" defer />
        <meta name="theme-color" content="#0c1016" />
        <script
          id="workspace-bootstrap-init"
          dangerouslySetInnerHTML={{ __html: workspaceBootstrapInitScript }}
        />
        <noscript>
          <style>{`:root body { visibility: visible !important; } :root [data-system-desktop] { visibility: visible !important; } :root [data-workspace-render-guard] { display: none !important; }`}</style>
        </noscript>
      </head>
      <body>
        <WorkspaceRenderGuard />
        <WorkspaceFoldersProvider initialPageIds={workspaceNavigationPageIds}>
          <NextIntlClientProvider messages={null}>{children}</NextIntlClientProvider>
        </WorkspaceFoldersProvider>
      </body>
    </html>
  );
}
