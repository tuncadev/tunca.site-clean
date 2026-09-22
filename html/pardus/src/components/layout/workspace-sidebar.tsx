"use client";

import { useWorkspaceFolders } from "@/components/ui/workspace-folders-provider";
import type { WorkspaceNavigationItem } from "@/content/components";
import type { WorkspacePageId } from "@/content/pages";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type WorkspaceSidebarProps = {
  activePage: WorkspacePageId;
  label: string;
  items: WorkspaceNavigationItem[];
  details?: readonly string[];
};

export function WorkspaceSidebar({ activePage, label, items, details }: WorkspaceSidebarProps) {
  const { openFolder } = useWorkspaceFolders();

  return (
    <nav aria-label={label} className="px-3 py-5 font-sans text-xs">
      <p className="text-quiet mb-3 px-3 font-mono text-[0.625rem] font-medium tracking-[0.1em] uppercase">
        {label}
      </p>
      <div className="grid gap-0.5">
        {items.map((page) => {
          const isCurrent = page.id === activePage;

          return (
            <Link data-track="pardus.workspace-sidebar.link-1" data-track-item={page.id}
              key={page.id}
              href={page.href}
              onClick={() => openFolder(page.id)}
              aria-label={page.label}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "text-muted hover:bg-surface-raised focus-visible:outline-focus relative flex min-h-10 items-center gap-2 rounded-md px-3 transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-1 motion-reduce:transition-none",
                isCurrent &&
                  "bg-surface-raised text-foreground before:bg-accent before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full",
              )}
            >
              <span className="text-[#6da9d0]" aria-hidden="true">
                {page.icon}
              </span>
              <span>{page.label}</span>
            </Link>
          );
        })}
      </div>

      {details?.length ? (
        <div className="border-line text-quiet mt-5 grid gap-1 border-t pt-4 font-mono text-[0.625rem] tracking-[0.05em] uppercase">
          {details.map((detail) => (
            <span key={detail} className="px-3">
              {detail}
            </span>
          ))}
        </div>
      ) : null}
    </nav>
  );
}
