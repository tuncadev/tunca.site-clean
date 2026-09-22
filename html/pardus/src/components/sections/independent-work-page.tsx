import { getCases } from "@/lib/cases/repository";
import { getIndependentWorkPageContent } from "@/content/components";
import { WorkspaceWindowBreadcrumb } from "@/components/ui/workspace-window-breadcrumb";
import type { AppLocale } from "@/i18n/routing";

export async function IndependentWorkPage({ locale }: { locale: AppLocale }) {
  const { content, data } = getIndependentWorkPageContent(locale);
  const cases = new Map((await getCases(locale)).map((item) => [item.id, item]));

  return (
    <>
      <WorkspaceWindowBreadcrumb windowTitle={content.windowTitle} />

      <header className="border-line border-b px-5 py-7 sm:px-8 sm:py-8">
        <p className="text-accent font-mono text-xs leading-5 font-medium tracking-[0.1em] uppercase">
          {content.eyebrow}
        </p>
        <h2
          id="workspace-independent-work-title"
          className="mt-2 max-w-[28ch] font-sans text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance"
        >
          {content.title}
        </h2>
        <p className="text-muted mt-3 max-w-[42rem] text-sm leading-6">{content.description}</p>
        <p className="text-quiet mt-4 max-w-[42rem] text-xs leading-5 italic">{content.note}</p>
      </header>

      <div className="gap-section flex flex-col px-5 py-8 sm:px-8">
        {data.groupOrder.map((groupId) => {
          const group = data.groups[groupId];
          const localizedGroup = content.groups[groupId];
          if (!group || !localizedGroup) return null;
          const itemIds = group.itemIds.filter((id) => cases.has(id));
          if (itemIds.length === 0) return null;

          return (
            <section key={groupId} aria-labelledby={`independent-work-group-${groupId}`}>
              <h3
                id={`independent-work-group-${groupId}`}
                className="text-quiet font-mono text-[0.6875rem] leading-4 font-medium tracking-[0.1em] uppercase"
              >
                {localizedGroup.label}
              </h3>
              <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {itemIds.map((itemId) => {
                  const item = cases.get(itemId);
                  if (!item) return null;

                  return (
                    <li
                      key={itemId}
                      className="border-line bg-surface flex flex-col gap-2 rounded-xl border p-5"
                    >
                      <h4 className="font-sans text-base leading-6 font-semibold tracking-[-0.01em]">
                        {item.title}
                      </h4>
                      <p className="text-muted text-sm leading-6">{item.summary}</p>
                      <p className="text-quiet mt-1 font-mono text-[0.625rem] leading-4 font-medium tracking-[0.07em] uppercase">
                        {item.facts.map((fact) => <span key={fact.label} translate={fact.translate}>{fact.label}: {fact.value}</span>)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
