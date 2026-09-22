import Link from "next/link";
import { getContact } from "@/data/contact";
export function HomeContact() {
  const contact = getContact();
  return <section className="home-contact"><div className="container"><p className="technical-label">Freelance / Project work</p><h2><Link data-track="simple.home-contact.link-1" href="/discuss-project">Discuss a project <span aria-hidden="true">↗</span></Link></h2><div className="home-contact-bottom"><p>Have a platform to build or a workflow to improve?<br />Let’s start with the problem.</p><div><p>Start a conversation through my public profiles,<br />or continue in our existing conversation.</p>{contact.upworkUrl && <a data-track="simple.home-contact.link-2" href={contact.upworkUrl}>Find me on Upwork ↗</a>}{contact.email && <a data-track="simple.home-contact.link-3" href={`mailto:${contact.email}`}>Email directly ↗</a>}<div className="contact-links">{contact.profiles.map((profile) => <a key={profile.label} data-track="simple.home-contact.profile" data-track-item={profile.label} href={profile.url}>{profile.label} ↗</a>)}</div></div></div></div></section>;
}
