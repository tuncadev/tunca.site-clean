import Link from "next/link";
import { HomeProjectSelector, type HomeSelection } from "./home-project-selector";
export function HomeHero({ items, count }: { items: HomeSelection[]; count: number }) {
  return <section className="home-hero" aria-labelledby="home-title"><div className="container">
    <div className="hero-positioning"><div><p className="technical-label">Independent engineering / Available for project conversations</p><h1 id="home-title">Senior Full-stack Developer <span>/ Technical Lead</span></h1><div className="hero-inline-actions"><Link data-track="simple.home-hero.link-1" className="button" href="/work">Explore work ↗</Link><Link data-track="simple.home-hero.link-2" href="/discuss-project" className="hero-secondary">Discuss a project ↗</Link></div></div><p>I build web platforms, business applications,<br className="desktop-break" /> AI systems, and automation.</p></div>
    <HomeProjectSelector items={items} variant="hero" />
    <div className="hero-actions"><a data-track="simple.home-hero.link-3" className="hero-client-jump" href="#selected-clients">More client work ↓</a><Link data-track="simple.home-hero.link-4" href="/work" className="hero-catalog-count"><strong>{count}</strong><span>projects in the collection<br />Find work like yours ↗</span></Link></div>
    <div className="hero-credibility"><span className="technical-label">Client websites & platforms</span><p>NiCE / Checkmarx / Buildots / Maruderm</p><a data-track="simple.home-hero.link-5" href="#selected-clients">Explore selected clients ↓</a></div>
  </div></section>;
}
