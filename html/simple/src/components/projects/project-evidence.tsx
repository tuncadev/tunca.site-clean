import Image from "next/image";
import Link from "next/link";
import type { ProjectPreview } from "@/features/projects/presentation";
import { capabilityLabel } from "@/features/projects/presentation";
import { languageTags } from "@/features/projects/query";

export function ProjectEvidence({ project, href, priority = false }: { project: ProjectPreview; href: string; priority?: boolean }) {
  return <div className="project-evidence" lang={languageTags[project.locale]}>
    <div className={`evidence-visual ${project.cover ? "" : "evidence-type"}`}>
      {project.cover ? <Image src={project.cover.src} alt={project.cover.alt} width={project.cover.width} height={project.cover.height} sizes="(max-width: 700px) 90vw, 52vw" priority={priority} />
        : <><span className="technical-label">Engineering focus</span><p>{project.focus}</p><span className="type-stack">{project.stack}</span></>}
    </div>
    <div className="evidence-copy"><div className="evidence-heading"><h3>{project.title}</h3><Link data-track="simple.project-evidence.link-1" href={href} aria-label={`View ${project.title}`} className="round-link">↗</Link></div>
      <p className="evidence-role">{project.role}<span aria-hidden="true"> / </span>{project.focus}</p>
      <p className="evidence-summary">{project.summary}</p>
      <div className="evidence-technology"><span className="technical-label">Built with</span><p>{project.stack}</p></div>
      <ul className="capability-labels" aria-label="Capabilities">{project.capabilityIds.map((id) => <li key={id}>{capabilityLabel(id)}</li>)}</ul>
    </div>
  </div>;
}
