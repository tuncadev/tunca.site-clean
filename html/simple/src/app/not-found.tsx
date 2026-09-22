import Link from "next/link";
export default function NotFound() {
  return <section className="container not-found-page"><div className="not-found-orbit" aria-hidden="true">404</div><div><p className="technical-label">404 / Unmapped territory</p><h1>A small detour.</h1><p>This page has moved, or the address is not quite right. The work is still here — let’s find your way back.</p><nav aria-label="Continue exploring"><Link href="/work" className="button">Explore projects ↗</Link><Link href="/" className="text-link">Back to the portfolio ↗</Link></nav></div></section>;
}
