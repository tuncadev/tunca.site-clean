import { getApproachPageContent } from "@/content/components";
import { WorkspaceWindowBreadcrumb } from "@/components/ui/workspace-window-breadcrumb";
import type { AppLocale } from "@/i18n/routing";

export function ApproachPage({ locale }: { locale: AppLocale }) {
  const content = getApproachPageContent(locale);

  return (
    <>
      <WorkspaceWindowBreadcrumb windowTitle={content.windowTitle} />

      <header className="border-line grid gap-4 border-b px-5 py-7 sm:px-8 sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.72fr)] lg:items-end lg:gap-10">
        <div>
          <p className="text-accent font-mono text-xs leading-5 font-medium tracking-[0.1em] uppercase">
            {content.eyebrow}
          </p>
          <h2
            id="workspace-approach-title"
            className="mt-2 max-w-[26ch] font-sans text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance"
          >
            {content.title}
          </h2>
        </div>
        <p className="text-muted max-w-[38rem] text-sm leading-6 lg:justify-self-end">
          {content.description}
        </p>
      </header>

      <ol className="border-line flex flex-col gap-6 border-b px-5 py-7 sm:px-8 sm:py-8">
        {content.phases.map((phase, index) => (
          <li key={phase.id} className="flex flex-col gap-3 sm:flex-row sm:gap-6">
            <span
              aria-hidden="true"
              className="text-accent font-mono text-xs leading-5 font-medium tracking-[0.1em] uppercase sm:w-16 sm:shrink-0"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="flex flex-col gap-2">
              <h3 className="font-sans text-lg font-semibold tracking-[-0.01em]">{phase.title}</h3>
              <p className="text-muted text-sm leading-6">{phase.description}</p>
              <ul className="text-quiet flex flex-col gap-1 text-sm leading-6">
                {phase.outputs.map((output) => (
                  <li key={output} className="flex gap-2">
                    <span aria-hidden="true" className="text-accent">
                      ›
                    </span>
                    <span>{output}</span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>

      <div className="px-5 py-7 sm:px-8 sm:py-8">
        <h3 className="text-quiet font-sans text-sm font-medium tracking-[0.04em] uppercase">
          {content.principlesTitle}
        </h3>
        <ul className="text-muted mt-3 flex flex-col gap-2 text-sm leading-6">
          {content.principles.map((principle) => (
            <li key={principle} className="flex gap-2">
              <span aria-hidden="true" className="text-accent">
                ›
              </span>
              <span>{principle}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
