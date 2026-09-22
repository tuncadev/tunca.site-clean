import { getAboutPageContent } from "@/content/components";
import { WorkspaceWindowBreadcrumb } from "@/components/ui/workspace-window-breadcrumb";
import type { AppLocale } from "@/i18n/routing";

export function AboutPage({ locale }: { locale: AppLocale }) {
  const { content, data } = getAboutPageContent(locale);

  return (
    <>
      <WorkspaceWindowBreadcrumb windowTitle={content.windowTitle} />

      <div className="grid grid-cols-1 gap-10 px-5 py-12 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(16rem,0.8fr)] lg:gap-12 lg:px-10 lg:py-16 xl:px-12">
        <div className="min-w-0">
          <p className="text-accent font-mono text-xs leading-5 font-medium tracking-[0.1em] uppercase">
            {content.eyebrow}
          </p>
          <h2
            id="workspace-about-title"
            className="mt-2 max-w-[20ch] font-sans text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance"
          >
            {content.title}
          </h2>

          <div className="text-muted mt-5 max-w-[58ch] space-y-4 text-sm leading-6">
            {content.intro.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <section aria-labelledby="about-scope-title" className="mt-10">
            <h3 id="about-scope-title" className="font-display text-lg font-semibold">
              {content.scopeTitle}
            </h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {data.scopeOrder.map((field) => (
                <li key={field}>
                  <span className="border-line bg-surface text-quiet rounded-full border px-2.5 py-1 font-mono text-[0.6875rem] leading-none">
                    {content.scope[field]}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="about-interests-title" className="mt-8">
            <h3 id="about-interests-title" className="font-display text-lg font-semibold">
              {content.interestsTitle}
            </h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {data.interestOrder.map((field) => (
                <li key={field}>
                  <span className="border-line bg-surface text-quiet rounded-full border px-2.5 py-1 font-mono text-[0.6875rem] leading-none">
                    {content.interests[field]}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex flex-col gap-8">
          <dl className="border-line bg-surface/35 self-start overflow-hidden rounded-xl border">
            {data.factOrder.map((field) => {
              const fact = content.facts[field];
              if (!fact) return null;

              return (
                <div
                  key={field}
                  className="border-line grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-b px-4 py-4 last:border-b-0 sm:grid-cols-[8.5rem_minmax(0,1fr)]"
                >
                  <dt className="text-quiet pt-0.5 font-mono text-[0.625rem] leading-4 font-medium tracking-[0.07em] uppercase">
                    {fact.label}
                  </dt>
                  <dd className="min-w-0 text-xs leading-5 font-semibold break-words">
                    {fact.value}
                  </dd>
                </div>
              );
            })}
          </dl>

          <section aria-labelledby="about-languages-title">
            <h3 id="about-languages-title" className="font-display text-lg font-semibold">
              {content.languagesTitle}
            </h3>
            <dl className="border-line mt-3 overflow-hidden rounded-xl border">
              {data.languageOrder.map((field) => {
                const language = content.languages[field];
                if (!language) return null;

                return (
                  <div
                    key={field}
                    className="border-line grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-b px-4 py-3 last:border-b-0 sm:grid-cols-[8.5rem_minmax(0,1fr)]"
                  >
                    <dt className="text-quiet pt-0.5 font-mono text-[0.625rem] leading-4 font-medium tracking-[0.07em] uppercase">
                      {language.label}
                    </dt>
                    <dd className="min-w-0 text-xs leading-5 font-semibold break-words">
                      {language.value}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>
        </div>
      </div>
    </>
  );
}
