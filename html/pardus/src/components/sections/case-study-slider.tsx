"use client";

import Image from "next/image";
import { useMemo, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import type { HomepageCaseStudyCategoryId, HomepageCaseStudyId } from "@/content/components";
import type { CaseCategoryId } from "@/lib/cases/types";
import { cn } from "@/lib/cn";

export type CaseStudySliderCase = {
  id: HomepageCaseStudyId;
  categoryIds: CaseCategoryId[];
  tag: string;
  title: string;
  summary: string;
  image: {
    src: string;
    width: number;
    height: number;
    alt: string;
  };
  facts: Array<{
    label: string;
    value: string;
    translate: "no" | undefined;
  }>;
};

type CaseStudySliderCategory = {
  id: HomepageCaseStudyCategoryId;
  label: string;
  caseIds: readonly HomepageCaseStudyId[];
};

type CaseStudySliderProps = {
  categories: readonly CaseStudySliderCategory[];
  cases: readonly CaseStudySliderCase[];
  messages: {
    tabsLabel: string;
    previous: string;
    next: string;
    carouselLabel: string;
    slideStatusPattern: string;
    slideLabelPattern: string;
  };
};

const desktopCardsQuery = "(min-width: 1024px)";
const initialSlideIndexes: Record<HomepageCaseStudyCategoryId, number> = {
  all: 0,
  web: 0,
  commerce: 0,
  ai: 0,
  automation: 0,
  applications: 0,
  desktop: 0,
};

function subscribeToVisibleCards(onStoreChange: () => void) {
  const query = window.matchMedia(desktopCardsQuery);
  query.addEventListener("change", onStoreChange);

  return () => query.removeEventListener("change", onStoreChange);
}

function getVisibleCardsSnapshot() {
  return window.matchMedia(desktopCardsQuery).matches ? 2 : 1;
}

function getVisibleCardsServerSnapshot() {
  return 1;
}

function formatPosition(pattern: string, current: number | string, total: number) {
  return pattern.replace("{current}", String(current)).replace("{total}", String(total));
}

export function CaseStudySlider({ categories, cases, messages }: CaseStudySliderProps) {
  const [activeCategory, setActiveCategory] = useState<HomepageCaseStudyCategoryId>("all");
  const [slideIndexes, setSlideIndexes] = useState(initialSlideIndexes);
  const visibleCards = useSyncExternalStore(
    subscribeToVisibleCards,
    getVisibleCardsSnapshot,
    getVisibleCardsServerSnapshot,
  );
  const caseById = useMemo(
    () => new Map(cases.map((caseStudy) => [caseStudy.id, caseStudy])),
    [cases],
  );

  const selectCategory = (categoryId: HomepageCaseStudyCategoryId) => {
    setActiveCategory(categoryId);
  };

  const moveSlide = (
    categoryId: HomepageCaseStudyCategoryId,
    slideCount: number,
    direction: -1 | 1,
  ) => {
    const maximumStart = Math.max(0, slideCount - Math.min(visibleCards, slideCount));
    if (maximumStart === 0) return;
    const movementStep = Math.min(visibleCards, slideCount);

    setSlideIndexes((current) => {
      const currentStart = Math.min(current[categoryId], maximumStart);
      const nextStart =
        direction === 1
          ? currentStart >= maximumStart
            ? 0
            : Math.min(Math.ceil((currentStart + 1) / movementStep) * movementStep, maximumStart)
          : currentStart <= 0
            ? maximumStart
            : Math.max(Math.floor((currentStart - 1) / movementStep) * movementStep, 0);

      return { ...current, [categoryId]: nextStart };
    });
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, categoryIndex: number) => {
    let nextIndex = categoryIndex;

    if (event.key === "ArrowRight") nextIndex = (categoryIndex + 1) % categories.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (categoryIndex - 1 + categories.length) % categories.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = categories.length - 1;
    else return;

    event.preventDefault();
    const nextCategory = categories[nextIndex];

    if (!nextCategory) return;

    selectCategory(nextCategory.id);
    document.getElementById(`case-category-${nextCategory.id}`)?.focus();
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label={messages.tabsLabel}
        aria-orientation="horizontal"
        className="border-line bg-surface flex items-center gap-2 overflow-x-auto border-b px-4 py-3 sm:px-5"
      >
        {categories.map((category, categoryIndex) => {
          const isActive = category.id === activeCategory;

          return (
            <button data-track="pardus.case-study-slider.button-1" data-track-item={category.id}
              key={category.id}
              id={`case-category-${category.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`case-panel-${category.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => selectCategory(category.id)}
              onKeyDown={(event) => handleTabKeyDown(event, categoryIndex)}
              className={cn(
                "border-line bg-surface-raised text-muted hover:border-accent/60 hover:bg-accent/10 hover:text-accent focus-visible:outline-focus relative flex min-h-11 min-w-max items-center gap-2 rounded-2xl border-[0.5px] px-4 text-left font-sans text-xs font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-2 motion-reduce:transition-none",
                isActive && "border-case-tab-active bg-case-tab-active/10 text-case-tab-active",
              )}
            >
              <span>{category.label}</span>
              <span
                className={cn(
                  "border-line bg-surface text-quiet rounded-full border px-1.5 py-0.5 font-mono text-[0.625rem] leading-none",
                  isActive &&
                    "border-case-tab-active/30 bg-case-tab-active/10 text-case-tab-active",
                )}
              >
                {category.caseIds.length}
              </span>
            </button>
          );
        })}
      </div>

      <div className="min-w-0">
        {categories.map((category) => {
          const categoryCases = category.caseIds.flatMap((caseId) => {
            const caseStudy = caseById.get(caseId);
            return caseStudy ? [caseStudy] : [];
          });
          const cardsInView = Math.min(visibleCards, categoryCases.length);
          const maximumStart = Math.max(0, categoryCases.length - cardsInView);
          const activeStart = Math.min(slideIndexes[category.id], maximumStart);
          const visibleEnd = Math.min(activeStart + cardsInView, categoryCases.length);
          const visibleRange =
            visibleEnd > activeStart + 1 ? `${activeStart + 1}–${visibleEnd}` : activeStart + 1;
          const canNavigate = maximumStart > 0;

          return (
            <div
              key={category.id}
              id={`case-panel-${category.id}`}
              role="tabpanel"
              aria-labelledby={`case-category-${category.id}`}
              hidden={category.id !== activeCategory}
            >
              <div className="border-line grid min-h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 border-b px-4 sm:px-5">
                <p
                  aria-live="polite"
                  aria-atomic="true"
                  className="text-quiet col-start-1 row-start-1 min-w-0 truncate font-mono text-[0.625rem] tracking-[0.08em] uppercase"
                >
                  {formatPosition(messages.slideStatusPattern, visibleRange, categoryCases.length)}
                </p>
                <div className="col-start-2 row-start-1 flex items-center gap-0.5 py-2">
                  <button data-track="pardus.case-study-slider.button-2" data-track-item={category.id}
                    type="button"
                    disabled={!canNavigate}
                    aria-label={messages.previous}
                    onClick={() => moveSlide(category.id, categoryCases.length, -1)}
                    className="group focus-visible:outline-focus inline-flex h-11 w-12 items-center justify-center focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span
                      aria-hidden="true"
                      className="border-case-slider-control/45 bg-case-slider-control/8 text-case-slider-control/85 shadow-case-slider-control group-hover:bg-case-slider-control/85 group-hover:text-case-slider-control-foreground group-disabled:border-line group-disabled:text-quiet inline-flex h-9 w-11 items-center justify-center rounded-md border text-xl leading-none font-semibold transition-colors duration-150 group-disabled:bg-transparent group-disabled:shadow-none motion-reduce:transition-none"
                    >
                      ‹
                    </span>
                  </button>
                  <button data-track="pardus.case-study-slider.button-3" data-track-item={category.id}
                    type="button"
                    disabled={!canNavigate}
                    aria-label={messages.next}
                    onClick={() => moveSlide(category.id, categoryCases.length, 1)}
                    className="group focus-visible:outline-focus inline-flex h-11 w-12 items-center justify-center focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span
                      aria-hidden="true"
                      className="border-case-slider-control/45 bg-case-slider-control/8 text-case-slider-control/85 shadow-case-slider-control group-hover:bg-case-slider-control/85 group-hover:text-case-slider-control-foreground group-disabled:border-line group-disabled:text-quiet inline-flex h-9 w-11 items-center justify-center rounded-md border text-xl leading-none font-semibold transition-colors duration-150 group-disabled:bg-transparent group-disabled:shadow-none motion-reduce:transition-none"
                    >
                      ›
                    </span>
                  </button>
                </div>
              </div>

              <div
                role="region"
                aria-roledescription="carousel"
                aria-label={messages.carouselLabel}
                className="overflow-hidden p-4 sm:p-5"
                data-visible-case-count={cardsInView}
              >
                <div
                  data-case-study-track
                  className="-mx-2 flex transition-transform duration-300 ease-out motion-reduce:transition-none"
                  style={{ transform: `translateX(-${activeStart * (100 / cardsInView)}%)` }}
                >
                  {categoryCases.map((caseStudy, slideIndex) => {
                    const isVisible =
                      slideIndex >= activeStart && slideIndex < activeStart + cardsInView;

                    return (
                      <div
                        key={caseStudy.id}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={formatPosition(
                          messages.slideLabelPattern,
                          slideIndex + 1,
                          categoryCases.length,
                        )}
                        aria-hidden={!isVisible}
                        data-case-study-card={caseStudy.id}
                        className="w-full shrink-0 px-2 lg:w-1/2"
                      >
                        <article className="border-line bg-surface flex h-full min-w-0 flex-col overflow-hidden rounded-xl border shadow-[0_0.625rem_1.5rem_rgb(0_0_0/18%)]">
                          <div className="bg-surface-raised border-line relative aspect-[1.55] overflow-hidden border-b">
                            <Image
                              src={caseStudy.image.src}
                              alt={caseStudy.image.alt}
                              fill
                              unoptimized
                              sizes="(min-width: 1024px) 34vw, 100vw"
                              className="object-cover object-top"
                            />
                          </div>

                          <div className="flex flex-1 flex-col p-5 sm:p-6">
                            <p className="text-accent font-mono text-[0.6875rem] leading-4 font-medium tracking-[0.1em] uppercase">
                              {caseStudy.tag}
                            </p>
                            <h3 className="mt-2 font-sans text-[clamp(1.5rem,2.8vw,2rem)] leading-[1.04] font-semibold tracking-[-0.04em] text-balance">
                              {caseStudy.title}
                            </h3>
                            <p className="text-muted mt-3 text-sm leading-6">{caseStudy.summary}</p>

                            <dl className="border-line mt-5 grid grid-cols-1 border-t sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                              {caseStudy.facts.map((fact) => (
                                <div
                                  key={fact.label}
                                  className="min-w-0 pt-4 sm:pr-3 lg:pr-0 xl:pr-3"
                                >
                                  <dt className="text-quiet font-mono text-[0.625rem] leading-4 font-medium tracking-[0.07em] uppercase">
                                    {fact.label}
                                  </dt>
                                  <dd
                                    translate={fact.translate}
                                    className="mt-1 text-xs leading-5 font-semibold break-words"
                                  >
                                    {fact.value}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        </article>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
