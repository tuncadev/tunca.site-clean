import { CaseStudySlider, type CaseStudySliderCase } from "@/components/sections/case-study-slider";
import { WorkspaceWindowBreadcrumb } from "@/components/ui/workspace-window-breadcrumb";
import { getHomepageCaseStudiesContent } from "@/content/components";
import type { AppLocale } from "@/i18n/routing";
import { getCases } from "@/lib/cases/repository";

export async function HomepageCaseStudies({ locale }: { locale: AppLocale }) {
  const { content, data } = getHomepageCaseStudiesContent(locale);
  const cases: CaseStudySliderCase[] = await getCases(locale);
  const categories = data.categories
    .map((category) => ({
      ...category,
      label: content.categories[category.id],
      caseIds:
        category.id === "all"
          ? cases.map((caseStudy) => caseStudy.id)
          : cases
              .filter((caseStudy) =>
                caseStudy.categoryIds.some((categoryId) => categoryId === category.id),
              )
              .map((caseStudy) => caseStudy.id),
    }))
    .filter((category) => category.id === "all" || category.caseIds.length > 0);

  return (
    <div id="case-studies">
      <WorkspaceWindowBreadcrumb windowTitle={content.windowTitle} />

      <header className="border-line grid gap-4 border-b px-5 py-7 sm:px-8 sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.72fr)] lg:items-end lg:gap-10">
        <div>
          <p className="text-accent font-mono text-xs leading-5 font-medium tracking-[0.1em] uppercase">
            {content.eyebrow}
          </p>
          <h2
            id="case-study-index-title"
            className="mt-2 max-w-[24ch] font-sans text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance"
          >
            {content.title}
          </h2>
        </div>
        <p className="text-muted max-w-[38rem] text-sm leading-6 lg:justify-self-end">
          {content.description}
        </p>
      </header>

      {cases.length ? (
        <CaseStudySlider
          categories={categories}
          cases={cases}
          messages={{
            tabsLabel: content.tabsLabel,
            previous: content.previous,
            next: content.next,
            carouselLabel: content.carouselLabel,
            slideStatusPattern: content.slideStatus,
            slideLabelPattern: content.slideLabel,
          }}
        />
      ) : (
        <div className="px-5 py-14 sm:px-8">
          <h3 className="font-display text-2xl font-semibold">{content.emptyTitle}</h3>
          <p className="text-muted mt-3 max-w-xl text-sm leading-6">{content.emptyDescription}</p>
        </div>
      )}
    </div>
  );
}
