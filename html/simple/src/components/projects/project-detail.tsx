import Link from "next/link";
import Image from "next/image";
import type { Project } from "@/features/projects/types";
import { languageTags } from "@/features/projects/query";
import { capabilityLabel, displayTitle } from "@/features/projects/presentation";
import { ProjectMediaGallery } from "./project-media-gallery";

export function ProjectDetail({ project, backHref, related = [] }: { project: Project; backHref: string; related?: Project[] }) {
  const title = displayTitle(project);
  const query = backHref.includes("?") ? backHref.slice(backHref.indexOf("?")) : "";
  return <article className={`detail-page detail-${project.slug} ${project.cover ? "has-media" : "text-first"}`} lang={languageTags[project.locale]}>
    <header className="detail-hero"><div className="container">
      <div className="detail-kicker"><Link data-track="simple.project-detail.link-1" href={backHref}>← Back to Work</Link><span className="technical-label">{project.flagshipOrder ? "Selected client" : "Project"} / {project.tag}</span></div>
      <h1>{title}<span className="detail-title-dot" aria-hidden="true">.</span></h1>
      <div className="detail-hero-grid"><p className="detail-scope">{project.focus}</p><dl><div><dt>Role</dt><dd>{project.role}</dd></div></dl></div>
    </div></header>
    {project.cover && <div className="detail-cover-stage"><div className="container detail-cover-composition"><span className="technical-label cover-side-label">01 / Interface</span><a data-track="simple.project-detail.link-2" href={project.cover.src} target="_blank" rel="noreferrer" aria-label={`Open full image: ${project.cover.alt}`}><Image src={project.cover.src} alt={project.cover.alt} width={project.cover.width} height={project.cover.height} sizes="(max-width: 700px) 92vw, 88vw" priority /></a><p className="cover-caption"><span>{title} / Project interface</span><span>Explore the full image ↗</span></p></div></div>}
    <section className="contribution-section"><div className="container contribution-grid"><div><p className="technical-label">{project.cover ? "02" : "01"} / About the project</p><h2>About<br />{title}.</h2></div>
      <div><p className="contribution-copy">{project.summary}</p><ul className="capability-labels">{project.capabilityIds.map((id) => <li key={id}>{capabilityLabel(id)}</li>)}</ul></div>
    </div></section>
    {project.cover && <ProjectMediaGallery project={project} />}
    {!!related.length && <section className="related-section container"><div className="related-heading"><p className="technical-label">Continue exploring</p><h2>Related projects.</h2><p>Explore similar types of work.</p></div><div className="related-projects">{related.map((item) => <Link data-track="simple.project-detail.link-3" href={`/work/${item.slug}${query}`} key={item.id}><span className="technical-label">{item.role}</span><h3>{displayTitle(item)} <span aria-hidden="true">↗</span></h3><p>{item.focus}</p></Link>)}</div></section>}
    <div className="container detail-end"><Link data-track="simple.project-detail.link-4" href={backHref}>← Explore all projects</Link><Link data-track="simple.project-detail.link-5" href="/discuss-project">Discuss a similar project ↗</Link></div>
  </article>;
}
