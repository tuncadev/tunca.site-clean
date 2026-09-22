// Production URLs are deliberate: local previews must never become canonical.
export const siteOrigin = 'https://www.tunca.site';
export function publicMetadata(title: string, description: string, pathname: string, language = 'en') {
  const url = siteOrigin + pathname;
  return {
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: { title, description, url, type: 'website' as const, siteName: 'Ozgur Murat Tunca', locale: language },
    twitter: { card: 'summary' as const, title, description },
  };
}
