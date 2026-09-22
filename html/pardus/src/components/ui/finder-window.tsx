"use client";

import { type ReactNode, useCallback, useRef } from "react";
import { useFinderWindow } from "@/components/ui/apple-desktop";
import { UbuntuFilesControls } from "@/components/ui/ubuntu-files-controls";
import { UbuntuFolderIcon } from "@/components/ui/ubuntu-folder-icon";
import { WindowCloseButton } from "@/components/ui/window-close-button";
import { WindowMaximizeButton } from "@/components/ui/window-maximize-button";
import { WindowMinimizeButton } from "@/components/ui/window-minimize-button";
import { WindowControls } from "@/components/ui/window-controls";
import { WindowsExplorerControls } from "@/components/ui/windows-explorer-controls";
import { WindowsFolderIcon } from "@/components/ui/windows-folder-icon";
import { useWorkspaceFolders } from "@/components/ui/workspace-folders-provider";
import type { WorkspacePageId } from "@/content/pages";
import { cn } from "@/lib/cn";

type FinderWindowProps = {
  pageId: WorkspacePageId;
  windowId: string;
  title: string;
  children: ReactNode;
  sidebar?: ReactNode;
  inspector?: ReactNode;
  toolbar?: ReactNode;
  footer?: ReactNode;
  className?: string;
};

function getWorkspacePath(windowId: string) {
  const path = windowId
    .replace(/^homepage-/, "")
    .replace(/^workspace-/, "")
    .replace(/[^a-z0-9-]+/gi, "-")
    .replace(/^-|-$/g, "");

  return `~/portfolio/${path || "home"}`;
}

export function FinderWindow({
  pageId,
  windowId,
  title,
  children,
  sidebar,
  inspector,
  toolbar,
  footer,
  className,
}: FinderWindowProps) {
  const windowRef = useRef<HTMLDivElement>(null);
  const { openFolderIds } = useWorkspaceFolders();
  const {
    close,
    closeLabel,
    maximizeLabel,
    maximized,
    minimize,
    minimizeLabel,
    phase,
    toggleMaximize,
  } = useFinderWindow(windowId, title);
  const handleMinimize = useCallback(() => {
    if (windowRef.current) {
      minimize(windowRef.current);
    }
  }, [minimize]);
  const handleClose = useCallback(() => close(pageId), [close, pageId]);
  const isClosed = !openFolderIds.has(pageId);
  const isUnavailable = isClosed || phase !== "open";

  return (
    <div
      ref={windowRef}
      tabIndex={-1}
      data-finder-window
      data-finder-window-id={windowId}
      data-finder-window-state={phase}
      data-finder-window-maximized={maximized ? "true" : "false"}
      hidden={isClosed || phase === "minimized"}
      aria-hidden={isUnavailable ? true : undefined}
      inert={isUnavailable}
      className={cn(
        "rounded-finder border-line bg-background shadow-finder overflow-hidden border",
        className,
      )}
    >
      <div
        data-finder-titlebar
        className="border-line bg-surface-raised grid min-h-13 grid-cols-[5.25rem_minmax(0,1fr)_5.25rem] items-center border-b px-3 sm:grid-cols-[10.5rem_minmax(0,1fr)_10.5rem] sm:px-4"
      >
        <div data-apple-files-controls className="flex items-center gap-5">
          <WindowControls
            closeControl={
              <WindowCloseButton label={closeLabel} onClose={handleClose} target={windowId} />
            }
            minimizeControl={
              <WindowMinimizeButton
                label={minimizeLabel}
                onMinimize={handleMinimize}
                target={windowId}
              />
            }
            maximizeControl={
              <WindowMaximizeButton
                label={maximizeLabel}
                maximized={maximized}
                onToggleMaximize={toggleMaximize}
                target={windowId}
              />
            }
          />
          <span className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            <span className="border-line text-muted grid size-8 place-items-center rounded-lg border text-sm">
              ‹
            </span>
            <span className="border-line text-muted grid size-8 place-items-center rounded-lg border text-sm">
              ›
            </span>
          </span>
        </div>

        <div data-ubuntu-files-title className="min-w-0 items-center gap-2">
          <UbuntuFolderIcon className="h-5 w-6 shrink-0" />
          <span className="shrink-0 font-sans text-xs font-semibold text-[#241f31]">{title}</span>
          <span
            translate="no"
            className="truncate font-mono text-[0.6875rem] font-medium text-[#c2410c]"
          >
            {getWorkspacePath(windowId)}
          </span>
        </div>

        <div data-windows-explorer-title className="min-w-0 items-center gap-2">
          <WindowsFolderIcon className="h-5 w-6 shrink-0" />
          <span className="shrink-0 font-sans text-xs font-semibold">{title}</span>
          <span aria-hidden="true" className="text-[var(--system-chrome-muted)]">
            ›
          </span>
          <span
            translate="no"
            className="truncate font-mono text-[0.6875rem] font-medium text-[var(--windows-path)]"
          >
            {getWorkspacePath(windowId).replace("~/", "This PC/")}
          </span>
        </div>

        <p
          data-apple-files-title
          className="flex min-w-0 items-center justify-center gap-2 text-center font-sans text-xs font-semibold"
        >
          <span
            aria-hidden="true"
            className="grid h-3.5 w-4.5 shrink-0 place-items-center rounded-[0.2rem] bg-[#6da9d0] text-[0.4rem] text-white"
          >
            ◆
          </span>
          <span className="truncate">{title}</span>
        </p>

        <div data-finder-toolbar className="flex justify-end gap-1.5">
          <span data-apple-files-toolbar className="contents">
            {toolbar ?? (
              <>
                <span
                  className="border-line text-muted hidden size-8 place-items-center rounded-lg border text-xs sm:grid"
                  aria-hidden="true"
                >
                  ▦
                </span>
                <span
                  className="border-line text-muted grid size-8 place-items-center rounded-lg border text-xs tracking-[0.1em]"
                  aria-hidden="true"
                >
                  •••
                </span>
              </>
            )}
          </span>
          <UbuntuFilesControls
            minimizeLabel={minimizeLabel}
            maximizeLabel={maximizeLabel}
            closeLabel={closeLabel}
            onMinimize={handleMinimize}
            onToggleMaximize={toggleMaximize}
            onClose={handleClose}
            maximized={maximized}
            target={windowId}
          />
          <WindowsExplorerControls
            minimizeLabel={minimizeLabel}
            maximizeLabel={maximizeLabel}
            closeLabel={closeLabel}
            onMinimize={handleMinimize}
            onToggleMaximize={toggleMaximize}
            onClose={handleClose}
            maximized={maximized}
            target={windowId}
          />
        </div>
      </div>

      <div
        data-finder-window-body
        className={cn(
          "min-w-0",
          sidebar && !inspector && "lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]",
          sidebar && inspector && "xl:grid xl:grid-cols-[12rem_minmax(0,1fr)_15rem]",
        )}
      >
        {sidebar ? (
          <aside data-finder-sidebar className="border-line bg-surface hidden border-r xl:block">
            {sidebar}
          </aside>
        ) : null}
        <div data-finder-content className="min-w-0">
          {children}
        </div>
        {inspector ? (
          <aside
            aria-labelledby="latest-writing-title"
            data-finder-inspector
            className="border-line bg-surface border-t xl:border-t-0 xl:border-l"
          >
            {inspector}
          </aside>
        ) : null}
      </div>

      {footer ? (
        <div className="border-line bg-surface text-quiet flex min-h-8 items-center justify-between gap-4 border-t px-4 font-mono text-[0.625rem] leading-4 tracking-[0.04em]">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
