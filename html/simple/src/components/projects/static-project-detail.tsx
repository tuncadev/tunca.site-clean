"use client";
import { useSearchParams } from "next/navigation";
import { ProjectDetail } from "./project-detail";
import { parseQuery, queryString } from "@/features/projects/query";
import type { Locale, Project } from "@/features/projects/types";
export function StaticProjectDetail({ byLocale }: { byLocale: Record<Locale, { project: Project; related: Project[] }> }) {
  const params = useSearchParams();
  const query = parseQuery(Object.fromEntries(params.entries()));
  return <ProjectDetail {...byLocale[query.lang]} backHref={`/work${queryString(query)}`} />;
}
