import { HomepageHeroStory } from "@/components/sections/homepage-hero-story";
import { WorkspaceWindowBreadcrumb } from "@/components/ui/workspace-window-breadcrumb";
import { getHomepageHeroContent } from "@/content/components";
import { getPageDefinition } from "@/content/pages";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

export function HomepageHero({ locale }: { locale: AppLocale }) {
  const { content, data } = getHomepageHeroContent(locale);
  const primaryPage = getPageDefinition(data.actions.primary.pageId);
  const secondaryPage = getPageDefinition(data.actions.secondary.pageId);
  const eyebrowSegments = content.eyebrow.split(" · ");
  const eyebrowColors = [
    "text-[var(--hero-eyebrow-1)]",
    "text-[var(--hero-eyebrow-2)]",
    "text-[var(--hero-eyebrow-3)]",
  ] as const;

  return (
    <>
      <WorkspaceWindowBreadcrumb windowTitle={content.windowTitle} />

      <div className="grid grid-cols-1 content-center gap-10 px-5 py-12 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,1.25fr)_minmax(16rem,0.75fr)] lg:gap-12 lg:px-10 lg:py-16 xl:px-12">
        <div className="min-w-0">
          <p className="mb-3 font-mono text-xs leading-5 font-medium tracking-[0.1em] uppercase">
            {eyebrowSegments.map((segment, index) => (
              <span key={segment} className={eyebrowColors[index] ?? eyebrowColors[2]}>
                {index > 0 ? " · " : null}
                {segment}
              </span>
            ))}
          </p>
          <h2
            id="homepage-hero-title"
            className="max-w-[13ch] font-sans text-[clamp(2.75rem,6vw,4.75rem)] leading-[0.96] font-semibold tracking-[-0.055em] text-balance"
          >
            <span className="block">{content.titleLead}</span>
            <span className="font-display block font-medium text-[var(--hero-title-accent)] italic">
              {content.titleAccent}
            </span>
          </h2>
          <HomepageHeroStory story={content.story} />
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link data-track="pardus.homepage-hero.link-1"
              href={primaryPage.route}
              className="bg-foreground text-background hover:bg-accent focus-visible:outline-focus active:bg-accent inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-3 motion-reduce:transition-none"
            >
              {content.primaryAction}
            </Link>
            <Link data-track="pardus.homepage-hero.link-2"
              href={secondaryPage.route}
              className="border-line-strong bg-surface text-foreground hover:bg-surface-raised focus-visible:outline-focus active:bg-surface-raised inline-flex min-h-11 items-center justify-center rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-3 motion-reduce:transition-none"
            >
              {content.secondaryAction}
            </Link>
          </div>
        </div>

        <dl className="border-line self-center overflow-hidden rounded-xl border bg-[color-mix(in_srgb,var(--palette-surface)_35%,transparent)]">
          {data.factOrder.map((field) => (
            <div
              key={field}
              className="border-line grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-b px-4 py-4 last:border-b-0 sm:grid-cols-[8.5rem_minmax(0,1fr)]"
            >
              <dt className="text-quiet flex items-start gap-3 pt-0.5 font-mono text-[0.625rem] leading-4 font-medium tracking-[0.07em] uppercase">
                <span
                  aria-hidden="true"
                  className="mt-[0.3125rem] size-1.5 shrink-0 rounded-full bg-[radial-gradient(circle_at_35%_30%,#dcfce7_0_18%,#4ade80_38%,#15803d_78%)] shadow-[0_0_4px_#86efac,0_0_10px_#22c55e,0_0_18px_rgb(34_197_94/0.45)] ring-1 ring-emerald-200/80"
                />
                <span>{content.facts[field].label}</span>
              </dt>
              <dd
                translate={data.nonTranslatableFacts.includes(field) ? "no" : undefined}
                className="min-w-0 text-xs leading-5 font-semibold break-words"
              >
                {content.facts[field].value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
