import { EnquiryForm } from "../../../../shared/enquiry-form";
import formCopy from "../../../../shared/enquiry-copy.json";
import { Link } from "@/i18n/navigation";
import { getContact } from "@/lib/contact";
import { getContactPageContent } from "@/content/components";
import { WorkspaceWindowBreadcrumb } from "@/components/ui/workspace-window-breadcrumb";
import type { AppLocale } from "@/i18n/routing";

export function ContactPage({ locale }: { locale: AppLocale }) {
  const content = getContactPageContent(locale);
  const contact = getContact();

  return (
    <>
      <WorkspaceWindowBreadcrumb windowTitle={content.windowTitle} />

      <header className="border-line grid gap-7 border-b px-5 py-8 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(16rem,0.75fr)] lg:items-end lg:gap-12">
        <div>
          <p className="text-accent font-mono text-xs leading-5 font-medium tracking-[0.1em] uppercase">
            {content.eyebrow}
          </p>
          <h2
            id="workspace-contact-title"
            className="mt-2 max-w-[22ch] font-sans text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance"
          >
            {content.title}
          </h2>
          <p className="text-muted mt-4 max-w-[42rem] text-sm leading-6">{content.description}</p>
        </div>

        <div className="border-line bg-surface rounded-xl border p-5">
          <p className="text-quiet font-mono text-[0.625rem] font-medium tracking-[0.08em] uppercase">
            {content.channelLabel}
          </p>
          <p className="mt-2 text-base leading-6 font-semibold">{content.channelTitle}</p>
          <p className="text-muted mt-2 text-xs leading-5">{content.channelDescription}</p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-3 text-sm">
            {contact.email && <a data-track="pardus.contact.email" className="text-accent underline underline-offset-4" href={`mailto:${contact.email}`}>{contact.email} ↗</a>}
            {contact.upworkUrl && <a data-track="pardus.contact.upwork" className="text-accent underline underline-offset-4" href={contact.upworkUrl}>Upwork ↗</a>}
            {contact.profiles.map((profile) => <a key={profile.label} data-track="pardus.contact.profile" data-track-item={profile.label} className="text-accent underline underline-offset-4" href={profile.url}>{profile.label} ↗</a>)}
          </div>
          <p className="border-line text-quiet mt-4 border-t pt-4 font-mono text-[0.6875rem] leading-5">
            {content.location}
          </p>
        </div>
      </header>

      <section className="px-5 py-8 sm:px-8">
        <p className="text-muted">{formCopy[locale].contactIntro}</p>
        <EnquiryForm mode="contact" locale={locale} theme="pardus" />
        <Link href="/discuss-project" className="text-accent underline underline-offset-4">{formCopy[locale].briefTitle} ↗</Link>
      </section>
      <div className="grid gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.72fr)] lg:gap-12">
        <section aria-labelledby="contact-fit-title">
          <h3 id="contact-fit-title" className="font-display text-xl font-semibold">
            {content.fitTitle}
          </h3>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {content.engagements.map((engagement) => (
              <li key={engagement.title} className="border-line rounded-xl border p-5">
                <h4 className="text-sm leading-5 font-semibold">{engagement.title}</h4>
                <p className="text-muted mt-2 text-xs leading-5">{engagement.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="contact-brief-title">
          <h3 id="contact-brief-title" className="font-display text-xl font-semibold">
            {content.briefTitle}
          </h3>
          <p className="text-muted mt-3 text-sm leading-6">{content.briefDescription}</p>
          <ul className="border-line mt-4 border-t">
            {content.briefItems.map((item) => (
              <li
                key={item}
                className="border-line text-muted flex gap-3 border-b py-3 text-sm leading-6"
              >
                <span aria-hidden="true" className="text-accent font-mono">
                  ›
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="bg-accent/10 text-accent mt-6 rounded-lg px-4 py-3 text-sm leading-6 font-medium">
            {content.closingNote}
          </p>
        </section>
      </div>
    </>
  );
}
