import Link from "next/link";
export function SiteFooter() {
  return <footer className="site-footer container"><p>Full-stack development.<br /><span className="muted">Web platforms, applications & automation.</span></p>
    <Link data-track="simple.site-footer.link-1" className="text-link" href="/discuss-project">Discuss a project <span aria-hidden="true">↗</span></Link>
  </footer>;
}
