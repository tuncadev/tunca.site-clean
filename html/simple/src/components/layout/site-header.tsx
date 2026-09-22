import Link from "next/link";
import { SiteNavigation } from "@/components/navigation/site-navigation";

export function SiteHeader() {
  return <header className="site-header container">
    <Link data-track="simple.site-header.link-1" href="/" className="wordmark" aria-label="Ozgur Murat Tunca — home"><img className="wordmark-logo" src="/simple/assets/images/tunca-tech-logo.webp" alt="Tunca Tech — Technology Solutions" /></Link>
    <SiteNavigation />
  </header>;
}
