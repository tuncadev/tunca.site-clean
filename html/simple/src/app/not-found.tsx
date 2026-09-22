import Link from "next/link";
export default function NotFound() {
  return <div className="container simple-page"><p className="eyebrow">404 — Not found</p><h1>Let’s find the work.</h1><p>This page is not in the collection.</p><Link data-track="simple.not-found.link-1" href="/work" className="text-link">Browse all projects ↗</Link></div>;
}
