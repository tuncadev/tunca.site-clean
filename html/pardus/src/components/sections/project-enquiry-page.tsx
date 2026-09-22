import { EnquiryForm } from "../../../../shared/enquiry-form";
import copy from "../../../../shared/enquiry-copy.json";
import { WorkspaceWindowBreadcrumb } from "@/components/ui/workspace-window-breadcrumb";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
export function ProjectEnquiryPage({ locale }: { locale: AppLocale }) {
  const c = copy[locale];
  return <><WorkspaceWindowBreadcrumb windowTitle={c.briefTitle} />
    <header className="border-line border-b px-5 py-8 sm:px-8"><h2 id="workspace-discuss-project-title" className="font-display text-3xl font-semibold">{c.briefTitle}</h2><p className="text-muted mt-4 max-w-2xl">{c.briefIntro}</p></header>
    <div className="px-5 py-8 sm:px-8"><EnquiryForm mode="brief" locale={locale} theme="pardus" /><Link href="/contact" className="text-accent underline underline-offset-4">{c.contactTitle} ↗</Link></div></>;
}
