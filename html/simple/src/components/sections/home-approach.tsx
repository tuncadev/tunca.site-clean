import Link from "next/link";
import { workingApproach } from "@/data/homepage";
export function HomeApproach({ publishedSlugs }: { publishedSlugs: string[] }) {
  return <section className="home-approach"><div className="container approach-layout"><div><p className="technical-label">04 / Working approach</p><h2>Built for the people<br />who use it.<br /><span>And own it next.</span></h2></div><dl>{workingApproach.map((item) => <div key={item.slug}><dt>{item.title}</dt><dd><p>{item.text}</p>{publishedSlugs.includes(item.slug) && <Link data-track="simple.home-approach.link-1" href={`/work/${item.slug}`}>{item.evidence} ↗</Link>}</dd></div>)}</dl></div></section>;
}
