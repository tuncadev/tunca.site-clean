import { getCapabilitiesPageContent } from "@/content/components";
import { WorkspaceWindowBreadcrumb } from "@/components/ui/workspace-window-breadcrumb";
import type { AppLocale } from "@/i18n/routing";

export function CapabilitiesPage({ locale }: { locale: AppLocale }) {
  const content = getCapabilitiesPageContent(locale);

  return (
    <>
      <WorkspaceWindowBreadcrumb windowTitle={content.windowTitle} />

      <header className="border-line grid gap-4 border-b px-5 py-7 sm:px-8 sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.72fr)] lg:items-end lg:gap-10">
        <div>
          <p className="text-accent font-mono text-xs leading-5 font-medium tracking-[0.1em] uppercase">
            {content.eyebrow}
          </p>
          <h2
            id="workspace-capabilities-title"
            className="mt-2 max-w-[26ch] font-sans text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance"
          >
            {content.title}
          </h2>
        </div>
        <p className="text-muted max-w-[38rem] text-sm leading-6 lg:justify-self-end">
          {content.description}
        </p>
      </header>

      <ul className="grid gap-4 px-5 py-7 sm:grid-cols-2 sm:gap-5 sm:px-8 sm:py-8 lg:grid-cols-3">
        {content.areas.map((area) => (
          <li key={area.id} className="border-line flex flex-col gap-3 border p-5">
            <h3 className="font-sans text-lg font-semibold tracking-[-0.01em]">{area.title}</h3>
            <p className="text-muted text-sm leading-6">{area.description}</p>
            <ul className="text-quiet flex flex-col gap-2 text-sm leading-6">
              {area.highlights.map((highlight) => (
                <li key={highlight} className="flex gap-2">
                  <span aria-hidden="true" className="text-accent">
                    ›
                  </span>
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
