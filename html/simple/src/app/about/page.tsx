import { publicMetadata } from "../../../../shared/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { AboutIntroduction, AboutStory } from "@/components/about/about-story";
import { AboutDetails } from "@/components/about/about-details";
import "@/styles/about.css";

export const metadata: Metadata = { title: "About Ozgur Murat Tunca", ...publicMetadata("About Ozgur Murat Tunca", "Senior full-stack developer and technical lead with 20+ years of experience. Based in Odesa, building web platforms, AI integrations and automation.", "/simple/about/") };
export default function AboutPage() {
  return <div className="about-page"><AboutIntroduction /><AboutStory /><AboutDetails />
    <section className="about-contact container" aria-labelledby="about-contact-title">
      <p className="technical-label">Next / A conversation</p><h2 id="about-contact-title">Have something<br />worth figuring out?</h2>
      <div><Link data-track="simple.about-page.link-1" className="button" href="/contact">Let’s talk ↗</Link><Link data-track="simple.about-page.link-2" className="text-link" href="/work">Explore the work ↗</Link></div>
    </section>
  </div>;
}
