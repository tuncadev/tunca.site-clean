"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import type { ProjectPreview } from "@/features/projects/presentation";
import { depthSelections } from "@/data/homepage";

const slideVariants = {
  enter: (direction: number) => ({ opacity: 0, x: direction > 0 ? 48 : -48 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction > 0 ? -48 : 48 }),
};

export function HomeDepth({ projects }: { projects: ProjectPreview[] }) {
  const slides = depthSelections.flatMap((selection) => {
    const project = projects.find((item) => item.slug === selection.slug);
    return project ? [{ selection, project }] : [];
  });
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const reduced = useReducedMotion();
  if (slides.length === 0) return null;
  const current = slides[index];

  function go(step: number) {
    setDirection(step);
    setIndex((value) => (value + step + slides.length) % slides.length);
  }

  return <section className="home-depth"><div className="container"><div className="home-section-heading"><p className="technical-label">02 / Applications & tools</p><h2>Tools for<br />everyday work.</h2><p>Applications and tools for research, recruitment, and desktop tasks.</p></div>
    <div className="depth-slider">
      <LazyMotion features={domAnimation}>
        <div className="depth-projects">
          <AnimatePresence mode="wait" initial={false}>
            <m.article key={current.project.id} className={`depth-project depth-project-0 depth-tone-${index % 3}`} custom={direction} variants={slideVariants}
              initial="enter" animate="center" exit="exit" transition={{ duration: reduced ? 0 : .32, ease: [.2, .7, .3, 1] }}>
              <div className="depth-visual">{current.project.cover ? <Image src={current.project.cover.src} alt={current.project.cover.alt} width={current.project.cover.width} height={current.project.cover.height} sizes="(max-width: 700px) 90vw, 40vw" />
                : <div className="depth-composition"><span className="technical-label">{current.selection.label} / Features</span><ul>{current.selection.markers.map((marker) => <li key={marker}>{marker}</li>)}</ul></div>}</div>
              <div className="depth-story"><p className="technical-label">{String(index + 1).padStart(2, "0")} / {current.selection.label} / {current.project.role}</p><h3><Link data-track="simple.home-depth.link-1" href={`/work/${current.project.slug}`}>{current.project.title} ↗</Link></h3><p className="depth-problem">{current.project.summary}</p></div>
            </m.article>
          </AnimatePresence>
        </div>
      </LazyMotion>
      <div className="depth-slider-bar">
        <button data-track="simple.home-depth.button-1" type="button" onClick={() => go(-1)} aria-label="Previous project">←</button>
        <span className="technical-label">{String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span>
        <button data-track="simple.home-depth.button-2" type="button" onClick={() => go(1)} aria-label="Next project">→</button>
      </div>
    </div>
  </div></section>;
}
