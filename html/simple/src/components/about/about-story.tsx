import Link from "next/link";
import about from "@/data/about.json";

export function AboutIntroduction() {
  return <section className="about-intro container" aria-labelledby="about-title">
    <div><p className="technical-label">About / The person behind the work</p>
      <h1 id="about-title">Ozgur<br />Murat Tunca<span className="accent">.</span></h1>
      <p className="about-role">Full-stack developer.<br />Lead WordPress developer.<br /><span>Curious by nature.</span></p>
      <a data-track="simple.about-story.link-1" className="text-link" href="#my-story">A little about my journey ↓</a>
    </div>
    <div className="about-intro-copy">
      <div className="about-experience"><strong>20+</strong><span>years of hands-on<br />development experience</span></div>
      {about.profile.intro.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      <div className="about-intro-links"><Link data-track="simple.about-story.link-2" href="/work">Selected work ↗</Link><Link data-track="simple.about-story.link-3" href="/contact">Get in touch ↗</Link></div>
    </div>
  </section>;
}

const titles = ["It started with an Amstrad.", "Learning another language.", "The problem comes first."];
export function AboutStory() {
  return <section id="my-story" className="about-story" aria-labelledby="story-title"><div className="container about-story-grid">
    <div className="about-story-aside"><p className="technical-label">01 / My programming story</p><h2 id="story-title">{about.motto}</h2><p className="about-aside-note">Systems, logic, patterns.<br />And a willingness to learn.</p></div>
    <div>{about.story.map((chapter, index) => <article key={titles[index]} className="about-chapter"><span className="technical-label">{String(index + 1).padStart(2, "0")}</span><h3>{titles[index]}</h3>{chapter.split("\n\n").map(paragraph => <p key={paragraph}>{paragraph}</p>)}</article>)}</div>
  </div></section>;
}
