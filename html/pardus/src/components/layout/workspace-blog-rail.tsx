import { getWorkspaceBlogRailContent } from "@/content/components";
import type { AppLocale } from "@/i18n/routing";

export function WorkspaceBlogRail({ locale }: { locale: AppLocale }) {
  const content = getWorkspaceBlogRailContent(locale);

  return (
    <div className="px-5 py-6 xl:px-4 xl:py-5" data-workspace-blog-rail>
      <p className="text-accent font-mono text-[0.625rem] font-medium tracking-[0.1em] uppercase">
        {content.eyebrow}
      </p>
      <h2
        className="font-display mt-2 text-2xl leading-tight font-semibold"
        id="latest-writing-title"
      >
        {content.title}
      </h2>
      <p className="text-muted mt-3 text-xs leading-5">{content.description}</p>

      <div className="border-line mt-6 grid border-t">
        {content.posts.map((post) => (
          <article className="border-line py-5 last:border-b-0 xl:border-b" key={post.title}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-accent font-mono text-[0.625rem] tracking-[0.08em] uppercase">
                {post.label}
              </p>
              <span className="border-line text-quiet rounded-full border px-2 py-1 font-mono text-[0.5625rem] tracking-[0.05em] uppercase">
                {post.status}
              </span>
            </div>
            <h3 className="mt-3 text-sm leading-5 font-semibold text-pretty">{post.title}</h3>
            <p className="text-muted mt-2 text-xs leading-5">{post.excerpt}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
