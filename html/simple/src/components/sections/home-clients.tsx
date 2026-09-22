import { HomeProjectSelector, type HomeSelection } from "./home-project-selector";
export function HomeClients({ items }: { items: HomeSelection[] }) {
  return <section id="selected-clients" className="home-clients"><div className="container">
    <div className="home-section-heading"><p className="technical-label">01 / Selected clients</p><h2>Selected websites.<br /><span>My development roles.</span></h2><p>Company context and my role<br />on each project.</p></div>
    <HomeProjectSelector items={items} variant="clients" />
  </div></section>;
}
