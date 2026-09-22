import about from "@/data/about.json";

export function AboutDetails() {
  return <>
    <section className="about-practice container" aria-labelledby="practice-title">
      <div className="about-section-heading"><p className="technical-label">02 / In practice</p><h2 id="practice-title">A broad toolkit.<br />A systems-first mindset.</h2></div>
      <ul className="about-scope" aria-label="Technical scope">{about.scope.map(item => <li key={item}>{item}</li>)}</ul>
      <div className="about-capabilities">{about.capabilities.map((area, index) => <article key={area.id} className="about-capability"><span className="technical-label">{String(index + 1).padStart(2, "0")}</span><div><h3>{area.title}</h3><p>{area.description}</p><ul>{area.highlights.map(item => <li key={item}>{item}</li>)}</ul></div></article>)}</div>
      <div className="about-principles"><h3>Principles I work by</h3><ul>{about.principles.map(item => <li key={item}>{item}</li>)}</ul></div>
    </section>
    <section className="about-personal" aria-labelledby="personal-title"><div className="container">
      <div className="about-section-heading"><p className="technical-label">03 / Beyond the code</p><h2 id="personal-title">A person, too.</h2></div>
      <div className="about-personal-grid"><div><h3>At a glance</h3><dl className="about-facts">{about.facts.map(fact => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl></div>
        <div><h3>Languages</h3><dl className="about-languages">{about.languages.map(language => <div key={language.label}><dt>{language.label}</dt><dd>{language.value}</dd></div>)}</dl>
          <div className="about-interests"><h3>Outside of work</h3><ul>{about.interests.map(interest => <li key={interest}>{interest}</li>)}</ul></div>
        </div>
      </div>
    </div></section>
  </>;
}
