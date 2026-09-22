import { publicMetadata } from "../../../shared/seo";
import type { Metadata } from "next";
import { getProjects } from "@/features/projects/repository";
import { projectPreview } from "@/features/projects/presentation";
import { HomeFeatured } from "@/components/sections/home-featured";
import { HomeDepth } from "@/components/sections/home-depth";
import { HomeCatalog } from "@/components/sections/home-catalog";
import { HomeApproach } from "@/components/sections/home-approach";
import { HomeContact } from "@/components/sections/home-contact";
import "@/styles/home.css";

// Export case content statically; select featured cases per visit in the browser.
export const dynamic = "force-static";

export const metadata: Metadata = { title: "Senior Full-stack Developer / Technical Lead", ...publicMetadata("Senior Full-stack Developer / Technical Lead", "Web platforms, business applications, AI systems and automation. Explore real client work and engineering projects for your next freelance engagement.", "/simple/") };
export default async function Home() {
  const projects = await getProjects();
  const previews = projects.map(projectPreview);
  const hero = projects.filter((project) => project.featured).map(projectPreview);
  const clients = projects.filter((project) => project.featuredSecondary).map(projectPreview);
  return <div className="home-page"><HomeFeatured hero={hero} clients={clients} count={projects.length} /><HomeDepth projects={previews} /><HomeCatalog count={projects.length} /><HomeApproach publishedSlugs={projects.map((project) => project.slug)} /><HomeContact /></div>;
}
