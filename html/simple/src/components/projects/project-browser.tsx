"use client";
import { useState } from "react";
import Link from "next/link";
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { ProjectEvidence } from "./project-evidence";
import { type ProjectPreview, capabilityLabel } from "@/features/projects/presentation";
import { languageTags, queryString, type ProjectQuery } from "@/features/projects/query";

export function ProjectBrowser({ projects, total, query }: { projects: ProjectPreview[]; total: number; query: ProjectQuery }) {
  const [pinned, setPinned] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const [initialQuery] = useState(queryString(query));
  const [initialProjectId] = useState(projects[0]?.id);
  const pinnedProject = projects.find((project) => project.id === pinned);
  const selected = pinnedProject ?? projects.find((project) => project.id === preview) ?? projects[0];
  const href = (project: ProjectPreview) => `/work/${project.slug}${queryString(query)}`;
  const select = (id: string) => { setPreview(id); setPinned((value) => value === id ? null : id); };
  return <LazyMotion features={domAnimation}>
    <section className="project-results" aria-labelledby="results-title">
      <div className="results-heading"><h2 id="results-title">{query.capability ? capabilityLabel(query.capability) : "Project index"}<span className="technical-label"> / {query.capability || query.q || query.technology || query.context ? "Matching work" : "Selected clients + complete catalog"}</span></h2><p role="status">{projects.length} <span>of {total}</span></p></div>
      {selected ? <div className="project-browser">
        <m.ol key={queryString(query)} initial={reduced || initialQuery === queryString(query) ? false : { opacity: .8 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : .14 }} className="browser-index" onMouseLeave={() => setPreview(null)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPreview(null); }}>
          {projects.map((project, index) => <li key={project.id} className={`browser-row ${selected.id === project.id ? "is-selected" : ""}`} lang={languageTags[project.locale]}
            onPointerEnter={(event) => { if (event.pointerType === "mouse") setPreview(project.id); }} onFocus={() => setPreview(project.id)}>
            <div className="row-top"><span className="technical-label">{String(index + 1).padStart(2, "0")} / {project.flagshipOrder ? "Selected client" : project.context ?? "Project"}</span>
              <button data-track="simple.project-browser.button-1" data-track-item={project.id} type="button" className="pin-control" aria-label={`${pinned === project.id ? "Unpin" : "Pin"} ${project.title} preview`} aria-pressed={pinned === project.id} aria-expanded={selected.id === project.id} onClick={() => select(project.id)}>{pinned === project.id ? "Pinned −" : "Inspect +"}</button></div>
            <h3><Link data-track="simple.project-browser.link-1" href={href(project)}>{project.title}<span aria-hidden="true">↗</span></Link></h3>
            <p className="row-focus">{project.focus}</p><p className="row-role">{project.role}<span>{project.stack}</span></p>
            {selected.id === project.id && <div className="mobile-evidence"><ProjectEvidence project={project} href={href(project)} /></div>}
          </li>)}
        </m.ol>
        <aside className="browser-inspector" aria-label="Project preview">
          <div className="inspector-bar"><span className="technical-label">{pinnedProject ? "Pinned selection" : "Project inspection"}</span>{pinnedProject ? <button data-track="simple.project-browser.button-2" data-track-item={pinnedProject.id} onClick={() => setPinned(null)}>Release pin ×</button> : <span>Hover to explore · Select to pin</span>}</div>
          <m.div key={selected.id} initial={reduced || initialProjectId === selected.id ? false : { opacity: .65, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduced ? 0 : .22, ease: [.2, .7, .3, 1] }}>
            <ProjectEvidence project={selected} href={href(selected)} priority={selected.id === projects[0]?.id} />
          </m.div>
        </aside>
      </div> : <div className="empty-state"><p className="technical-label">0 matches</p><h3>Let’s widen the search.</h3><p>Try another term or remove a filter to explore the full collection.</p><Link data-track="simple.project-browser.link-2" className="button" href={`/work${queryString({ q: "", capability: "", technology: "", context: "", lang: query.lang })}`}>View all {total} projects ↗</Link></div>}
    </section>
  </LazyMotion>;
}
