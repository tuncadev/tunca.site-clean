import Link from "next/link";
import type { Project } from "@/features/projects/types";
export function FlagshipIndex({ projects }: { projects: Project[] }) {
  return <aside className="flagship-index" aria-labelledby="flagship-title"><div><h2 id="flagship-title" className="eyebrow">Selected client work</h2><p>Websites, commerce<br /> & content platforms.</p></div>
    <ul>{projects.filter((project) => project.flagshipOrder !== undefined).sort((a, b) => a.flagshipOrder! - b.flagshipOrder!).map((project) => <li key={project.id}><Link data-track="simple.flagship-index.link-1" href={`/work/${project.slug}${project.requestedLocale === 'en' ? '' : `?lang=${project.requestedLocale}`}`}><span>{project.title}</span><span aria-hidden="true" className="muted">↗</span></Link></li>)}</ul>
  </aside>;
}
