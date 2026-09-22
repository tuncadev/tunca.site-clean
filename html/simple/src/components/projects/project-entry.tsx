import Link from "next/link";
import Image from "next/image";
import { contexts } from "@/data/project-taxonomy";
import { languageTags, queryString, type ProjectQuery } from "@/features/projects/query";
import type { Project } from "@/features/projects/types";

export function ProjectEntry({ project, index, query }: { project: Project; index: number; query: ProjectQuery }) {
  const href = `/work/${project.slug}${queryString(query)}`;
  return <li className={`project-entry ${project.cover ? "has-image" : "text-first"}`} lang={languageTags[project.locale]}>
    <span className="project-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
    <div className="project-story"><p className="eyebrow">{project.tag}</p><h2><Link data-track="simple.project-entry.link-1" href={href}>{project.title}<span aria-hidden="true" className="entry-arrow">↗</span></Link></h2><p className="project-summary">{project.summary}</p>
      <div className="project-meta"><span>{project.role}</span>{project.context && <span lang="en">{contexts[project.context]}</span>}</div>
      <p className="project-stack">{project.stack}</p>
    </div>
    {project.cover ? <Link data-track="simple.project-entry.link-2" className="project-image" href={href} tabIndex={-1} aria-hidden="true"><Image src={project.cover.src} alt="" width={project.cover.width} height={project.cover.height} sizes="(max-width: 600px) 90vw, (max-width: 900px) 32vw, 340px" /></Link>
      : <div className="project-focus"><span className="eyebrow">{project.facts.find((fact) => fact.value === project.focus)?.label ?? "Focus"}</span><p>{project.focus}</p></div>}
  </li>;
}
