import { HomeProjectSelector, type HomeSelection } from "./home-project-selector";
export function HomeClients({ items }: { items: HomeSelection[] }) {
  return <section id="selected-clients" className="home-clients"><div className="container">
    <div className="home-section-heading"><p className="technical-label">01 / Selected clients</p><h2>Serious companies.<br /><span>Specific contributions.</span></h2><p>Real-world web platforms.<br />A clear account of my role.</p></div>
    <HomeProjectSelector items={items} variant="clients" />
  </div></section>;
}
