"use client";
import { useSearchParams } from "next/navigation";
import type { Project, Locale } from "@/features/projects/types";
import { ProjectFilters } from "@/components/projects/project-filters";
import { ProjectBrowser } from "@/components/projects/project-browser";
import { parseQuery, filterProjects } from "@/features/projects/query";
import { filterOptions } from "@/features/projects/filter-options";
import { projectPreview, orderForBrowser } from "@/features/projects/presentation";

export function StaticWork({ byLocale }: { byLocale: Record<Locale, Project[]> }) {
  const params = useSearchParams();
  const query = parseQuery(Object.fromEntries(params.entries()));
  const projects = byLocale[query.lang];
  const results = orderForBrowser(filterProjects(projects, query));
  const active = !!(query.q || query.capability || query.technology || query.context);
  return <div className="work-page">
    <header className="work-intro"><div className="container"><p className="technical-label">Independent engineering / Selected work</p>
      <div className="work-intro-grid"><h1>Serious work.<br /><span>Across the stack.</span></h1><div><p>Web platforms. AI systems.<br />Automation that does the work.</p><span className="intro-signature">Senior Full-stack Developer / Dev Lead</span></div></div>
      <div className="work-intro-bottom"><span>{String(projects.length).padStart(2, "0")} projects. Find the experience your project needs.</span><a data-track="simple.static-work.link-1" href="#results-title">Explore the collection ↓</a></div>
    </div></header>
    <div className="container"><ProjectFilters query={query} options={filterOptions(projects)} active={active} />
      <ProjectBrowser projects={results.map(projectPreview)} total={projects.length} query={query} />
    </div>
  </div>;
}
