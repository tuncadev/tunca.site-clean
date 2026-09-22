import type { Project } from "@/features/projects/types";

/** Relationships are limited to those explicitly described by these case summaries. */
export function ProjectSystem({ project }: { project: Project }) {
  if (project.slug !== "maruderm" || project.locale !== "en") return null;
  return <section className="project-system"><div className="container">
    <div className="system-heading"><p className="technical-label">Engineering / Headless commerce</p><h2>One storefront.<br />Connected operations.</h2><p>Product discovery, checkout, local delivery branches, and multiple payment methods.</p></div>
    <div className="system-relationship" role="img" aria-label="Next.js storefront connected to WooCommerce operations. WPGraphQL is part of the documented stack.">
      <div><span className="technical-label">Customer experience</span><h3>Next.js</h3><p>Multilingual storefront</p></div>
      <div className="system-connection"><span>Connected commerce</span><b aria-hidden="true">↔</b><span>WPGraphQL in the stack</span></div>
      <div><span className="technical-label">Commerce operations</span><h3>WooCommerce</h3><p>Store operations</p></div>
    </div>
  </div></section>;
}
