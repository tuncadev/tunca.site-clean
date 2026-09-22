import { getInsightsPageContent } from "@/content/components";
import { WorkspaceWindowBreadcrumb } from "@/components/ui/workspace-window-breadcrumb";
import type { AppLocale } from "@/i18n/routing";

export function InsightsPage({ locale }: { locale: AppLocale }) {
  const { content, data } = getInsightsPageContent(locale);

  return (
    <>
      <WorkspaceWindowBreadcrumb windowTitle={content.windowTitle} />

      <header className="border-line border-b px-5 py-7 sm:px-8 sm:py-8">
        <p className="text-accent font-mono text-xs leading-5 font-medium tracking-[0.1em] uppercase">
          {content.eyebrow}
        </p>
        <h2
          id="workspace-insights-title"
          className="mt-2 max-w-[28ch] font-sans text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance"
        >
          {content.title}
        </h2>
        <p className="text-muted mt-3 max-w-[42rem] text-sm leading-6">{content.description}</p>
        <p className="text-quiet mt-4 max-w-[42rem] text-xs leading-5 italic">{content.note}</p>
      </header>

      <ul className="gap-section flex flex-col px-5 py-8 sm:px-8">
        {data.postOrder.map((postId) => {
          const post = content.posts[postId];
          if (!post) return null;

          return (
            <li key={postId} className="border-line bg-surface rounded-xl border p-5 sm:p-6">
              <article>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-accent font-mono text-[0.6875rem] leading-4 font-medium tracking-[0.1em] uppercase">
                    {post.topic}
                  </p>
                  <span
                    aria-hidden="true"
                    className="text-quiet font-mono text-[0.6875rem] leading-4"
                  >
                    ·
                  </span>
                  <p className="border-line bg-surface-raised text-quiet rounded-full border px-1.5 py-0.5 font-mono text-[0.625rem] leading-none">
                    {post.status}
                  </p>
                </div>
                <h3 className="mt-2 font-sans text-lg leading-6 font-semibold tracking-[-0.02em]">
                  {post.title}
                </h3>
                <p className="text-muted mt-2 text-sm leading-6">{post.excerpt}</p>
              </article>
            </li>
          );
        })}
      </ul>
    </>
  );
}
