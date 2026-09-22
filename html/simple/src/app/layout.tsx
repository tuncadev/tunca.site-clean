import localFont from "next/font/local";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import "@/styles/globals.css";

const display = localFont({ src: "../styles/fonts/SpaceGrotesk.ttf", variable: "--font-display", display: "swap", weight: "300 700" });

export const metadata: Metadata = {
  title: { default: "Tunca — Full-stack development", template: "%s — Tunca" },
  description: "Selected client work, web platforms, applications, AI and automation. Explore projects by capability and technology.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={display.variable}><head><script src="/tracking.js" defer /></head><body>
    <a data-track="simple.layout.link-1" className="skip-link" href="#main">Skip to content</a>
    <SiteHeader />
    <main id="main" tabIndex={-1}>{children}</main>
    <SiteFooter />
  </body></html>;
}
