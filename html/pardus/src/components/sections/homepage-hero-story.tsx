"use client";

import { useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

type HomepageHeroStoryProps = {
  story: {
    carouselLabel: string;
    continueReading: string;
    restart: string;
    previous: string;
    position: string;
    slideLabel: string;
    slides: string[];
  };
};

function formatPosition(pattern: string, current: number, total: number) {
  return pattern.replace("{current}", String(current)).replace("{total}", String(total));
}

export function HomepageHeroStory({ story }: HomepageHeroStoryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const total = story.slides.length;
  const isFirst = activeIndex === 0;
  const isLast = activeIndex === total - 1;

  const showPrevious = () => setActiveIndex((current) => Math.max(0, current - 1));
  const continueReading = () =>
    setActiveIndex((current) => (current >= total - 1 ? 0 : current + 1));

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") showPrevious();
    else if (event.key === "ArrowRight") continueReading();
    else if (event.key === "Home") setActiveIndex(0);
    else if (event.key === "End") setActiveIndex(total - 1);
    else return;

    event.preventDefault();
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={story.carouselLabel}
      onKeyDown={handleKeyDown}
      className="border-line mt-6 max-w-[39rem] overflow-hidden rounded-lg border"
      data-hero-story
    >
      <div className="border-line bg-surface flex min-h-11 items-center justify-between gap-3 border-b pl-4 sm:pl-5">
        <p className="text-quiet shrink-0 font-mono text-[0.625rem] tracking-[0.08em] uppercase">
          {formatPosition(story.position, activeIndex + 1, total)}
        </p>
        <div className="flex self-stretch">
          <button data-track="pardus.homepage-hero-story.button-1"
            type="button"
            disabled={isFirst}
            aria-label={story.previous}
            onClick={showPrevious}
            className="border-line text-foreground hover:bg-surface-raised focus-visible:outline-focus disabled:text-quiet inline-flex min-w-11 items-center justify-center border-l text-lg transition-colors duration-150 focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-offset-[-3px] disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none"
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button data-track="pardus.homepage-hero-story.button-2"
            type="button"
            onClick={continueReading}
            aria-label={isLast ? story.restart : story.continueReading}
            className="border-line text-foreground hover:bg-surface-raised focus-visible:outline-focus inline-flex min-h-11 items-center justify-center gap-1.5 border-l px-2.5 text-[0.6875rem] font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-offset-[-3px] motion-reduce:transition-none sm:gap-2 sm:px-4 sm:text-xs"
          >
            <span>{isLast ? story.restart : story.continueReading}</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </div>

      <div className="bg-surface-raised/35 grid px-4 py-4 sm:px-5 sm:py-5">
        {story.slides.map((slide, index) => {
          const isActive = index === activeIndex;

          return (
            <p
              key={index}
              role={isActive ? "group" : undefined}
              aria-roledescription={isActive ? "slide" : undefined}
              aria-label={
                isActive ? formatPosition(story.slideLabel, activeIndex + 1, total) : undefined
              }
              aria-live={isActive ? "polite" : undefined}
              aria-atomic={isActive ? "true" : undefined}
              aria-hidden={isActive ? undefined : true}
              className={cn(
                "text-muted col-start-1 row-start-1 text-sm leading-6 whitespace-pre-line sm:text-base sm:leading-[1.7]",
                isActive ? "visible" : "invisible",
              )}
              data-hero-story-slide={isActive ? index + 1 : undefined}
            >
              {slide}
            </p>
          );
        })}
      </div>
    </div>
  );
}
