import type { Metadata } from "next";
import { Suspense } from "react";
import { getProjects } from "@/features/projects/repository";
import { locales, type Locale, type Project } from "@/features/projects/types";
import { StaticWork } from "@/components/projects/static-work";
export const metadata: Metadata = { title: "Work", description: "Explore client websites, full-stack applications, AI and automation projects by capability and technology." };
export default async function WorkPage() {
  const entries = await Promise.all(locales.map(async (locale) => [locale, await getProjects(locale)] as const));
  return <Suspense fallback={<div className="container simple-page"><h1>Selected work</h1><p>Loading the project collection…</p></div>}><StaticWork byLocale={Object.fromEntries(entries) as Record<Locale, Project[]>} /></Suspense>;
}
