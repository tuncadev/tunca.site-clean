import Image from "next/image";
import type { Project } from "@/features/projects/types";
import { displayTitle } from "@/features/projects/presentation";

export function ProjectMediaGallery({ project }: { project: Project }) {
  // The detail crop is explicitly a second view of the source, not additional proof.
  return <section className="media-section"><div className="container">
    <div className="media-heading"><p className="technical-label">Interface study</p><h2>A closer look.</h2><p>{project.focus}</p></div>
    {project.media.map((media, index) => <figure className={`media-composition ${index % 2 ? "media-alternate" : ""}`} key={media.id}>
      <div className="media-caption"><span className="technical-label">{String(index + 1).padStart(2, "0")} / {index === 0 ? "Detail crop" : "Project screenshot"}</span><h3>{displayTitle(project)}</h3><p>{media.caption ?? (index === 0 ? "Enlarged view of the supplied interface screenshot." : media.alt)}</p><a data-track="simple.project-media-gallery.link-1" href={media.src} target="_blank" rel="noreferrer">Open complete image ↗</a></div>
      <a data-track="simple.project-media-gallery.link-2" className={index === 0 ? "media-crop" : "media-full"} href={media.src} target="_blank" rel="noreferrer" aria-label={`Open complete image: ${media.alt}`}><Image src={media.src} alt={media.alt} width={media.width} height={media.height} sizes="(max-width: 700px) 95vw, 72vw" /></a>
    </figure>)}
  </div></section>;
}
