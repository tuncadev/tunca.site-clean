import { publicMetadata } from "../../../../../shared/seo";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getProjects } from "@/features/projects/repository";
import { locales, type Locale, type Project } from "@/features/projects/types";
import { relatedProjects } from "@/features/projects/presentation";
import { ProjectDetail } from "@/components/projects/project-detail";
import { StaticProjectDetail } from "@/components/projects/static-project-detail";
type Props = { params: Promise<{ slug: string }> };
export async function generateStaticParams() { return (await getProjects()).map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = (await getProjects()).find((item) => item.slug === slug);
  return project ? { title: project.title, ...publicMetadata(project.title, project.summary, `/simple/work/${project.slug}/`) } : { title: "Project not found", robots: { index: false, follow: true } };
}
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const entries = await Promise.all(locales.map(async (locale) => {
    const projects = await getProjects(locale);
    const project = projects.find((item) => item.slug === slug);
    if (!project) notFound();
    return [locale, { project, related: relatedProjects(project, projects) }] as const;
  }));
  const byLocale = Object.fromEntries(entries) as Record<Locale, { project: Project; related: Project[] }>;
  return <Suspense fallback={<ProjectDetail {...byLocale.en} backHref="/work" />}><StaticProjectDetail byLocale={byLocale} /></Suspense>;
}
