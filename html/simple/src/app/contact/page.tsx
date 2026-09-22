import { EnquiryForm } from "../../../../shared/enquiry-form";
import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/typography/page-intro";
import { getContact } from "@/data/contact";
export const metadata: Metadata = { title: "Contact" };
export default function ContactPage() {
  const contact = getContact();
  return <div className="container simple-page"><PageIntro eyebrow="Freelance & project work" title="Let’s talk about it."><p>A quick question or introduction? Send a short message below.</p></PageIntro><EnquiryForm mode="contact" theme="simple" /><p><Link className="text-link" href="/discuss-project">Have a project or employment offer? Share a detailed brief ↗</Link></p><div className="reading-copy"><p>Start a conversation through one of my public profiles below, or continue in our existing email or message thread. Include a little context about your project.</p>
    {<div className="contact-links">{contact.email && <a data-track="simple.contact-page.link-1" className="text-link" href={`mailto:${contact.email}`}>{contact.email} ↗</a>}{contact.upworkUrl && <a data-track="simple.contact-page.link-2" className="text-link" href={contact.upworkUrl}>View my Upwork profile ↗</a>}{contact.profiles.map((profile) => <a key={profile.label} data-track="simple.contact-page.profile" data-track-item={profile.label} className="text-link" href={profile.url}>{profile.label} ↗</a>)}</div>}
    <Link data-track="simple.contact-page.link-3" className="text-link" href="/work">Find a relevant project ↗</Link></div></div>;
}
