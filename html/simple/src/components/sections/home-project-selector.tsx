"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { type ProjectPreview } from "@/features/projects/presentation";

export interface HomeSelection { label: string; project: ProjectPreview; tone: string }
export function HomeProjectSelector({ items, variant }: { items: HomeSelection[]; variant: "hero" | "clients" }) {
  const [selected, setSelected] = useState(0);
  const reduced = useReducedMotion();
  const current = items[selected] ?? items[0];
  if (!current) return null;
  const { project } = current;
  return <LazyMotion features={domAnimation}><div className={`home-selector ${variant}-selector tone-${current.tone}`}>
    <div className="home-selector-index" role="group" aria-label={variant === "hero" ? "Explore featured company work" : "Explore selected clients"}>
      {items.map((item, index) => <button data-track="simple.home-project-selector.button-1" data-track-item={`${variant}:${item.project.id}`} key={item.project.id} type="button" aria-pressed={selected === index} aria-controls={`${variant}-evidence`} className={selected === index ? "is-active" : ""}
        onClick={() => setSelected(index)} onFocus={() => setSelected(index)} onPointerEnter={(event) => { if (event.pointerType === "mouse") setSelected(index); }}>
        <span className="selector-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
        <span className="selector-content">
          <span className="selector-title-row"><span>{item.label}</span><span className="technical-label selector-role">{item.project.role}</span></span>
          <span className="selector-stack">{item.project.stack}</span>
        </span>
        <span className="selector-arrow" aria-hidden="true">↗</span>
      </button>)}
      {variant === "clients" && <p className="client-scope-note">Website, frontend & content-platform contributions.<br />Explore each project for the specific scope.</p>}
    </div>
    <div id={`${variant}-evidence`} className="home-evidence" aria-label={variant === "hero" ? "Featured company project preview" : "Client project preview"}>
      <div className="home-evidence-bar"><span className="technical-label">{variant === "hero" ? "In practice" : "Selected engagement"}</span><span>{String(selected + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span></div>
      <m.div key={project.id} initial={selected === 0 || reduced ? false : { opacity: .6, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduced ? 0 : .22 }}>
        {project.cover ? <Link data-track="simple.home-project-selector.link-1" data-track-item={project.id} className="home-project-media" href={`/work/${project.slug}`} tabIndex={-1}><Image src={project.cover.src} alt={project.cover.alt} width={project.cover.width} height={project.cover.height} sizes="(max-width: 700px) 90vw, 50vw" priority={variant === "hero" && selected === 0} /></Link>
          : <div className="home-workflow"><span className="technical-label">Project scope</span><p>{project.focus}</p><span className="workflow-note">{project.stack}</span></div>}
        <div className="home-evidence-copy"><div className="home-evidence-title"><h3><Link data-track="simple.home-project-selector.link-2" data-track-item={project.id} href={`/work/${project.slug}`}>{project.title} <span aria-hidden="true">↗</span></Link></h3><span className="technical-label home-evidence-role">{project.role}</span></div>
          <p className="home-evidence-stack">{project.stack}</p>
          <p className="home-contribution">{variant === "hero" ? project.focus : project.summary}</p>
        </div>
      </m.div>
      <span className="sr-only" role="status">Showing {project.title}. {project.role}.</span>
    </div>
  </div></LazyMotion>;
}
