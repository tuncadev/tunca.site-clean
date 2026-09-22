import Link from "next/link";
import { primaryFilters } from "@/features/projects/presentation";
export function HomeCatalog({ count }: { count: number }) {
  return <section className="home-catalog"><div className="container catalog-layout"><div><p className="technical-label">03 / Find relevant work</p><h2>Your project.<br />A relevant starting point.</h2><p>Browse by the experience you need.</p><Link data-track="simple.home-catalog.link-1" className="catalog-total" href="/work"><strong>{count}</strong><span>published projects<br />Explore the full collection ↗</span></Link></div>
    <nav aria-label="Find work by capability">{primaryFilters.filter((filter) => filter.value).map((filter, index) => <Link data-track="simple.home-catalog.link-2" href={`/work?capability=${filter.value}`} key={filter.value}><span className="technical-label">0{index + 1}</span><span>{filter.value === "ai-automation" ? "AI & Automation" : filter.label}</span><span aria-hidden="true">↗</span></Link>)}</nav>
  </div></section>;
}
