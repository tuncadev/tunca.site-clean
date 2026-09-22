"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteNavigation() {
  const pathname = usePathname();
  return <nav aria-label="Main navigation" className="site-nav">
    {[['/work', 'Work'], ['/about', 'About'], ['/contact', 'Contact'], ['/discuss-project', 'Discuss a project']].map(([href, label]) =>
      <Link data-track="simple.site-navigation.link-1" key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined}>{label}{label === "Contact" && <span aria-hidden="true"> ↗</span>}</Link>)}
    <a data-track="simple.site-navigation.link-2" href="/index.html">Change experience ↗</a>
  </nav>;
}
