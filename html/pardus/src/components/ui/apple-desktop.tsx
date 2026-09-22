"use client";

import {
  createContext,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { SystemClock } from "@/components/ui/system-clock";
import { SystemThemeIcon } from "@/components/ui/system-theme-icon";
import { UbuntuFolderIcon } from "@/components/ui/ubuntu-folder-icon";
import { UbuntuTopPanel, type UbuntuTopPanelMessages } from "@/components/ui/ubuntu-top-panel";
import { useSystemTheme } from "@/components/ui/use-system-theme";
import { WindowsFolderIcon } from "@/components/ui/windows-folder-icon";
import { WindowsStartIcon } from "@/components/ui/windows-start-icon";
import { useWorkspaceFolders } from "@/components/ui/workspace-folders-provider";
import type { WorkspacePageId } from "@/content/pages";
import { Link } from "@/i18n/navigation";
import type { AppPathname } from "@/i18n/metadata";
import type { AvailableSystemThemeId } from "@/lib/system-themes";
import { createWindowMinimizeAnimation } from "@/lib/window-minimize-animation";

export type AppleDesktopMessages = {
  dockLabel: string;
  ubuntuLauncherLabel: string;
  windowsTaskbarLabel: string;
  launcherShortcuts: string;
  windowsStart: string;
  openFolderMenu: string;
  closeFolder: string;
  openFolder: string;
  folderClosed: string;
  folderOpened: string;
  minimizeFinder: string;
  maximizeFolder: string;
  restoreFolderSize: string;
  restoreFinder: string;
  restoreFiles: string;
  restoreExplorer: string;
  finderMinimized: string;
  filesMinimized: string;
  explorerMinimized: string;
  finderRestored: string;
  filesRestored: string;
  explorerRestored: string;
  minimizedFinderWindows: string;
  minimizedFilesWindows: string;
  minimizedExplorerWindows: string;
};

export type SystemLauncherItem = {
  id: WorkspacePageId;
  label: string;
  href: AppPathname;
  active: boolean;
};

export type FinderWindowPhase = "open" | "minimizing" | "minimized" | "restoring";

type FinderWindowRecord = {
  windowId: string;
  title: string;
  phase: Exclude<FinderWindowPhase, "open">;
};

type FinderWindowRequest = {
  windowId: string;
  title: string;
  element: HTMLElement;
};

type AppleDesktopContextValue = {
  finderWindows: FinderWindowRecord[];
  isFinderMaximized: boolean;
  closeFinder: (pageId: WorkspacePageId, windowId: string, title: string) => void;
  closeFinderLabel: string;
  minimizeFinder: (request: FinderWindowRequest) => void;
  minimizeFinderLabel: string;
  toggleMaximizeFinder: () => void;
  maximizeFinderLabel: string;
  restoreFinderSizeLabel: string;
};

const AppleDesktopContext = createContext<AppleDesktopContextValue | null>(null);

function useAppleDesktopContext() {
  const context = useContext(AppleDesktopContext);

  if (!context) {
    throw new Error("Folder window controls must be used inside AppleDesktop");
  }

  return context;
}

function formatFinderMessage(pattern: string, title: string) {
  return pattern.replace("{title}", title);
}

function afterNextPaint(callback: () => void) {
  requestAnimationFrame(() => requestAnimationFrame(callback));
}

function positionFolderMenu(
  trigger: HTMLButtonElement,
  menu: HTMLElement,
  systemTheme: AvailableSystemThemeId,
) {
  const triggerRect = trigger.getBoundingClientRect();
  const menuRect = menu.getBoundingClientRect();
  const viewportMargin = 12;
  const triggerGap = 12;
  const maxLeft = Math.max(viewportMargin, window.innerWidth - menuRect.width - viewportMargin);
  const maxTop = Math.max(viewportMargin, window.innerHeight - menuRect.height - viewportMargin);
  const opensBesideTrigger =
    systemTheme === "ubuntu" && window.matchMedia("(min-width: 768px)").matches;
  const preferredLeft = opensBesideTrigger
    ? triggerRect.right + triggerGap
    : triggerRect.left + triggerRect.width / 2 - menuRect.width / 2;
  const preferredTop = opensBesideTrigger
    ? triggerRect.bottom - menuRect.height
    : triggerRect.top - menuRect.height - triggerGap;

  menu.dataset.folderMenuPlacement = opensBesideTrigger ? "right" : "above";
  menu.style.left = `${Math.round(Math.min(Math.max(preferredLeft, viewportMargin), maxLeft))}px`;
  menu.style.top = `${Math.round(Math.min(Math.max(preferredTop, viewportMargin), maxTop))}px`;
}

export function useFinderWindow(windowId: string, title: string) {
  const {
    finderWindows,
    isFinderMaximized,
    closeFinder,
    closeFinderLabel,
    minimizeFinder,
    minimizeFinderLabel,
    toggleMaximizeFinder,
    maximizeFinderLabel,
    restoreFinderSizeLabel,
  } = useAppleDesktopContext();
  const finderWindow = finderWindows.find((item) => item.windowId === windowId);
  const minimize = useCallback(
    (element: HTMLElement) => minimizeFinder({ windowId, title, element }),
    [minimizeFinder, title, windowId],
  );

  return {
    minimize,
    minimizeLabel: formatFinderMessage(minimizeFinderLabel, title),
    close: (pageId: WorkspacePageId) => closeFinder(pageId, windowId, title),
    closeLabel: formatFinderMessage(closeFinderLabel, title),
    phase: finderWindow?.phase ?? "open",
    maximized: isFinderMaximized,
    toggleMaximize: toggleMaximizeFinder,
    maximizeLabel: formatFinderMessage(
      isFinderMaximized ? restoreFinderSizeLabel : maximizeFinderLabel,
      title,
    ),
  };
}

function FinderFolderIcon() {
  return (
    <span aria-hidden="true" className="relative block h-10 w-12">
      <span className="absolute inset-x-1 top-1.5 h-8 rotate-[-5deg] rounded-[0.55rem] bg-[#8dd4fa]/65 shadow-sm" />
      <svg
        viewBox="0 0 48 40"
        className="absolute inset-0 size-full drop-shadow-[0_5px_7px_rgb(0_70_120/28%)]"
        aria-hidden="true"
      >
        <path
          d="M3.5 9.5A4.5 4.5 0 0 1 8 5h10.2l4 4H40a4.5 4.5 0 0 1 4.5 4.5v18A4.5 4.5 0 0 1 40 36H8a4.5 4.5 0 0 1-4.5-4.5Z"
          fill="#58b9ed"
          stroke="white"
          strokeOpacity="0.72"
        />
        <path d="M4 14h40v17.5A4 4 0 0 1 40 35.5H8a4 4 0 0 1-4-4Z" fill="#76cafa" />
        <path d="M7 17h34" stroke="white" strokeOpacity="0.55" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function WorkspaceSearchIcon() {
  return (
    <span
      aria-hidden="true"
      data-workspace-search-icon
      className="grid size-10 place-items-center rounded-xl bg-[#172132]/90 text-white shadow-[inset_0_1px_rgb(255_255_255/18%),0_5px_10px_rgb(0_0_0/22%)]"
    >
      <svg viewBox="0 0 32 32" className="size-7 fill-none stroke-current">
        <circle cx="13.5" cy="13.5" r="7.25" strokeWidth="2.25" />
        <path d="m18.75 18.75 6.25 6.25" strokeLinecap="round" strokeWidth="2.75" />
      </svg>
    </span>
  );
}

type AppleDesktopProps = {
  children: ReactNode;
  messages: AppleDesktopMessages;
  ubuntuTopPanelMessages: UbuntuTopPanelMessages;
  launcherItems: SystemLauncherItem[];
};

export function AppleDesktop({
  children,
  messages,
  ubuntuTopPanelMessages,
  launcherItems,
}: AppleDesktopProps) {
  const {
    openFolderIds,
    isWorkspaceWindowMaximized,
    closeFolder,
    openFolder,
    restoreWorkspaceWindowSize,
    toggleWorkspaceWindowMaximized,
  } = useWorkspaceFolders();
  const systemTheme = useSystemTheme();
  const isUbuntu = systemTheme === "ubuntu";
  const isWindows = systemTheme === "windows";
  const [isFolderMenuOpen, setIsFolderMenuOpen] = useState(false);
  const [finderWindows, setFinderWindows] = useState<FinderWindowRecord[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const finderAnimationsRef = useRef(new Map<string, Animation>());
  const finderElementsRef = useRef(new Map<string, HTMLElement>());
  const finderDockButtonsRef = useRef(new Map<string, HTMLButtonElement>());
  const folderMenuButtonRef = useRef<HTMLButtonElement>(null);
  const folderMenuRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!isFolderMenuOpen) return;

    const trigger = folderMenuButtonRef.current;
    const menu = folderMenuRef.current;

    if (!trigger || !menu) return;

    const updatePosition = () => positionFolderMenu(trigger, menu, systemTheme);
    const resizeObserver = new ResizeObserver(updatePosition);

    updatePosition();
    resizeObserver.observe(trigger);
    resizeObserver.observe(menu);
    window.addEventListener("resize", updatePosition);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updatePosition);
    };
  }, [isFolderMenuOpen, systemTheme]);

  useEffect(() => {
    if (!isFolderMenuOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      setIsFolderMenuOpen(false);
      folderMenuButtonRef.current?.focus();
    };
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) return;
      if (
        folderMenuRef.current?.contains(target) ||
        folderMenuButtonRef.current?.contains(target)
      ) {
        return;
      }

      setIsFolderMenuOpen(false);
    };

    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutsidePointer);

    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
    };
  }, [isFolderMenuOpen]);

  const watchFinderMinimize = useCallback((windowId: string, animation: Animation) => {
    void animation.finished
      .then(() => {
        if (finderAnimationsRef.current.get(windowId) === animation && animation.playbackRate > 0) {
          setFinderWindows((current) =>
            current.map((item) =>
              item.windowId === windowId ? { ...item, phase: "minimized" } : item,
            ),
          );
        }
      })
      .catch(() => undefined);
  }, []);

  const minimizeFinder = useCallback(
    ({ windowId, title, element }: FinderWindowRequest) => {
      restoreWorkspaceWindowSize();
      finderElementsRef.current.set(windowId, element);
      setFinderWindows((current) => {
        const existing = current.find((item) => item.windowId === windowId);

        if (existing) {
          return current.map((item) =>
            item.windowId === windowId ? { ...item, title, phase: "minimizing" } : item,
          );
        }

        return [...current, { windowId, title, phase: "minimizing" }];
      });
      setAnnouncement(
        formatFinderMessage(
          isUbuntu
            ? messages.filesMinimized
            : isWindows
              ? messages.explorerMinimized
              : messages.finderMinimized,
          title,
        ),
      );

      afterNextPaint(() => {
        const target = finderDockButtonsRef.current.get(windowId);

        if (!target) {
          setFinderWindows((current) => current.filter((item) => item.windowId !== windowId));
          return;
        }

        const activeAnimation = finderAnimationsRef.current.get(windowId);
        let animation: Animation;

        if (activeAnimation && activeAnimation.playbackRate < 0) {
          activeAnimation.playbackRate = 1;
          activeAnimation.play();
          animation = activeAnimation;
        } else {
          activeAnimation?.cancel();
          animation = createWindowMinimizeAnimation(element, target, `finder-genie-${windowId}`);
          finderAnimationsRef.current.set(windowId, animation);
        }

        watchFinderMinimize(windowId, animation);
        target.focus();
      });
    },
    [
      isUbuntu,
      isWindows,
      messages.explorerMinimized,
      messages.filesMinimized,
      messages.finderMinimized,
      restoreWorkspaceWindowSize,
      watchFinderMinimize,
    ],
  );

  const restoreFinder = useCallback(
    (finderWindow: FinderWindowRecord) => {
      const { windowId, title } = finderWindow;

      setFinderWindows((current) =>
        current.map((item) =>
          item.windowId === windowId ? { ...item, phase: "restoring" } : item,
        ),
      );

      afterNextPaint(() => {
        const animation = finderAnimationsRef.current.get(windowId);
        const element = finderElementsRef.current.get(windowId);

        const finishRestore = () => {
          animation?.cancel();
          finderAnimationsRef.current.delete(windowId);
          finderElementsRef.current.delete(windowId);
          setFinderWindows((current) => current.filter((item) => item.windowId !== windowId));
          setAnnouncement(
            formatFinderMessage(
              isUbuntu
                ? messages.filesRestored
                : isWindows
                  ? messages.explorerRestored
                  : messages.finderRestored,
              title,
            ),
          );
          afterNextPaint(() => element?.focus());
        };

        if (!animation) {
          finishRestore();
          return;
        }

        animation.playbackRate = -1;
        animation.play();
        void animation.finished
          .then(() => {
            if (
              finderAnimationsRef.current.get(windowId) === animation &&
              animation.playbackRate < 0
            ) {
              finishRestore();
            }
          })
          .catch(() => undefined);
      });
    },
    [
      isUbuntu,
      isWindows,
      messages.explorerRestored,
      messages.filesRestored,
      messages.finderRestored,
    ],
  );

  const closeFinder = useCallback(
    (pageId: WorkspacePageId, windowId: string, title: string) => {
      restoreWorkspaceWindowSize();
      finderAnimationsRef.current.get(windowId)?.cancel();
      finderAnimationsRef.current.delete(windowId);
      finderElementsRef.current.delete(windowId);
      setFinderWindows((current) => current.filter((item) => item.windowId !== windowId));
      closeFolder(pageId);
      setAnnouncement(formatFinderMessage(messages.folderClosed, title));
      afterNextPaint(() => folderMenuButtonRef.current?.focus());
    },
    [closeFolder, messages.folderClosed, restoreWorkspaceWindowSize],
  );
  const toggleMaximizeFinder = useCallback(() => {
    setIsFolderMenuOpen(false);
    toggleWorkspaceWindowMaximized();
  }, [toggleWorkspaceWindowMaximized]);

  const activeFinderWindow = finderWindows[0];
  const activateLauncherItem = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, item: SystemLauncherItem) => {
      openFolder(item.id);

      if (!item.active || !activeFinderWindow) {
        return;
      }

      event.preventDefault();
      restoreFinder(activeFinderWindow);
    },
    [activeFinderWindow, openFolder, restoreFinder],
  );
  const isLauncherItemActive = (item: SystemLauncherItem) =>
    item.active && openFolderIds.has(item.id) && !activeFinderWindow;
  const openLauncherItems = launcherItems.filter((item) => openFolderIds.has(item.id));
  const toggleFolderMenu = useCallback(() => {
    setIsFolderMenuOpen((current) => {
      const next = !current;

      if (next) {
        afterNextPaint(() => {
          folderMenuRef.current
            ?.querySelector<HTMLAnchorElement>("[data-folder-menu-link]")
            ?.focus();
        });
      }

      return next;
    });
  }, []);
  const activateFolderMenuItem = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, item: SystemLauncherItem) => {
      const wasClosed = !openFolderIds.has(item.id);
      openFolder(item.id);
      setIsFolderMenuOpen(false);

      if (wasClosed) {
        setAnnouncement(formatFinderMessage(messages.folderOpened, item.label));
      }

      if (item.active) {
        event.preventDefault();
        afterNextPaint(() => {
          document.querySelector<HTMLElement>("[data-finder-window]")?.focus();
        });
      }
    },
    [messages.folderOpened, openFolder, openFolderIds],
  );

  return (
    <AppleDesktopContext.Provider
      value={{
        finderWindows,
        isFinderMaximized: isWorkspaceWindowMaximized,
        closeFinder,
        closeFinderLabel: messages.closeFolder,
        minimizeFinder,
        minimizeFinderLabel: messages.minimizeFinder,
        toggleMaximizeFinder,
        maximizeFinderLabel: messages.maximizeFolder,
        restoreFinderSizeLabel: messages.restoreFolderSize,
      }}
    >
      <div
        data-apple-desktop
        data-system-desktop
        data-window-maximized={isWorkspaceWindowMaximized ? "true" : "false"}
        className="system-desktop page-shell text-foreground relative min-h-dvh overflow-x-hidden p-2 transition-colors duration-150 motion-reduce:transition-none"
      >
        <UbuntuTopPanel messages={ubuntuTopPanelMessages} />

        <div data-desktop-workspace-stage className="desktop-workspace-stage">
          {children}
        </div>

        <nav
          aria-label={
            isUbuntu
              ? messages.ubuntuLauncherLabel
              : isWindows
                ? messages.windowsTaskbarLabel
                : messages.dockLabel
          }
          data-system-launcher
          className="apple-dock fixed inset-x-0 z-40 flex justify-center px-4"
        >
          <div
            data-minimized-finder-count={finderWindows.length}
            data-system-launcher-tray
            tabIndex={0}
            className="border-line-strong focus-visible:outline-focus pointer-events-auto flex min-h-18 max-w-[calc(100vw-2rem)] items-center overflow-x-auto rounded-[1.55rem] border bg-[color-mix(in_srgb,var(--system-chrome)_68%,transparent)] px-2.5 py-2 shadow-[0_16px_38px_rgb(0_0_0/35%),inset_0_1px_rgb(255_255_255/65%)] backdrop-blur-2xl focus-visible:outline-3 focus-visible:outline-offset-3"
          >
            <div data-system-launcher-center className="contents">
              <div data-folder-menu className="relative shrink-0">
                <button data-track="pardus.apple-desktop.button-1"
                  ref={folderMenuButtonRef}
                  type="button"
                  aria-label={isWindows ? messages.windowsStart : messages.openFolderMenu}
                  title={isWindows ? messages.windowsStart : messages.openFolderMenu}
                  aria-expanded={isFolderMenuOpen}
                  aria-controls="workspace-folder-menu"
                  onClick={toggleFolderMenu}
                  className="focus-visible:outline-focus grid size-14 place-items-center rounded-xl transition-colors duration-150 hover:bg-white/20 focus-visible:outline-3 focus-visible:outline-offset-2 motion-reduce:transition-none"
                >
                  <span data-apple-folder-menu-icon>
                    <WorkspaceSearchIcon />
                  </span>
                  <span
                    data-ubuntu-folder-menu-icon
                    aria-hidden="true"
                    className="grid size-10 place-items-center rounded-full bg-white/8 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/12%)]"
                  >
                    <SystemThemeIcon systemTheme="ubuntu" className="size-7" />
                  </span>
                  <span data-windows-folder-menu-icon aria-hidden="true">
                    <WindowsStartIcon />
                  </span>
                </button>
              </div>

              <div
                data-ubuntu-launcher-shortcuts
                role="group"
                aria-label={messages.launcherShortcuts}
              >
                {openLauncherItems.map((item) => (
                  <Link data-track="pardus.apple-desktop.link-1" data-track-item={item.id}
                    key={item.id}
                    href={item.href}
                    onClick={(event) => activateLauncherItem(event, item)}
                    aria-label={item.label}
                    aria-current={isLauncherItemActive(item) ? "page" : undefined}
                    title={item.label}
                    data-ubuntu-launcher-shortcut={item.id}
                    className="focus-visible:outline-focus relative flex h-16 min-w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-white transition-colors duration-150 hover:bg-white/12 focus-visible:outline-3 focus-visible:outline-offset-2 motion-reduce:transition-none"
                  >
                    <span data-apple-launcher-icon>
                      <FinderFolderIcon />
                    </span>
                    <span data-ubuntu-launcher-icon>
                      <UbuntuFolderIcon />
                    </span>
                    <span data-windows-launcher-icon>
                      <WindowsFolderIcon />
                    </span>
                    <span className="w-full truncate text-center font-sans text-[0.5625rem] leading-3 font-medium">
                      {item.label}
                    </span>
                  </Link>
                ))}
              </div>

              {finderWindows.length > 0 ? (
                <>
                  <span
                    aria-hidden="true"
                    data-launcher-separator
                    className="mx-1.5 h-10 w-px shrink-0 bg-[color-mix(in_srgb,var(--system-chrome-text)_22%,transparent)]"
                  />
                  <div
                    role="group"
                    aria-label={
                      isUbuntu
                        ? messages.minimizedFilesWindows
                        : isWindows
                          ? messages.minimizedExplorerWindows
                          : messages.minimizedFinderWindows
                    }
                    data-minimized-window-group
                    className="flex shrink-0 items-center gap-0.5"
                  >
                    {finderWindows.map((finderWindow) => (
                      <button data-track="pardus.apple-desktop.button-2"
                        key={finderWindow.windowId}
                        ref={(element) => {
                          if (element) {
                            finderDockButtonsRef.current.set(finderWindow.windowId, element);
                          } else {
                            finderDockButtonsRef.current.delete(finderWindow.windowId);
                          }
                        }}
                        type="button"
                        onClick={() => restoreFinder(finderWindow)}
                        aria-label={formatFinderMessage(
                          isUbuntu
                            ? messages.restoreFiles
                            : isWindows
                              ? messages.restoreExplorer
                              : messages.restoreFinder,
                          finderWindow.title,
                        )}
                        title={finderWindow.title}
                        data-finder-dock-button={finderWindow.windowId}
                        data-finder-dock-state={finderWindow.phase}
                        className="group/folder focus-visible:outline-focus relative flex h-16 max-w-24 min-w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 transition-transform duration-200 hover:-translate-y-1 focus-visible:-translate-y-1 focus-visible:outline-3 focus-visible:outline-offset-3 active:translate-y-0 motion-reduce:transition-none"
                      >
                        <span data-apple-launcher-icon>
                          <FinderFolderIcon />
                        </span>
                        <span data-ubuntu-launcher-icon>
                          <UbuntuFolderIcon />
                        </span>
                        <span data-windows-launcher-icon>
                          <WindowsFolderIcon />
                        </span>
                        <span className="w-full truncate text-center font-sans text-[0.5625rem] leading-3 font-medium text-[var(--system-chrome-text)]">
                          {finderWindow.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </div>

            <span
              data-windows-taskbar-tray
              aria-hidden="true"
              className="ml-auto items-center gap-2 px-1 text-[var(--system-chrome-text)]"
            >
              <svg viewBox="0 0 20 20" className="size-3.5 fill-none stroke-current">
                <path
                  d="M3.5 8.5a9.5 9.5 0 0 1 13 0M6 11a5.8 5.8 0 0 1 8 0M8.6 13.6a2 2 0 0 1 2.8 0"
                  strokeLinecap="round"
                />
                <circle cx="10" cy="16" r="0.8" fill="currentColor" stroke="none" />
              </svg>
              <svg viewBox="0 0 20 20" className="size-3.5 fill-current">
                <path d="M3 8h3l4-3.5v11L6 12H3Zm9.2-.8a4 4 0 0 1 0 5.6l1 1a5.4 5.4 0 0 0 0-7.6Z" />
              </svg>
              <SystemClock mode="windows" />
            </span>
          </div>
        </nav>

        <section
          ref={folderMenuRef}
          id="workspace-folder-menu"
          aria-labelledby="workspace-folder-menu-title"
          hidden={!isFolderMenuOpen}
          className="border-line-strong grid w-72 gap-1 rounded-[0.9rem] border bg-[color-mix(in_srgb,var(--system-chrome)_92%,transparent)] p-3 text-[var(--system-chrome-text)] shadow-[0_1.5rem_4rem_rgb(0_0_0/35%)] backdrop-blur-2xl"
        >
          <p id="workspace-folder-menu-title" className="px-2 py-1 font-sans text-xs font-semibold">
            {messages.launcherShortcuts}
          </p>
          <div className="grid grid-cols-2 gap-1">
            {launcherItems.map((item) => (
              <Link data-track="pardus.apple-desktop.link-2" data-track-item={item.id}
                key={item.id}
                href={item.href}
                onClick={(event) => activateFolderMenuItem(event, item)}
                aria-label={formatFinderMessage(messages.openFolder, item.label)}
                aria-current={isLauncherItemActive(item) ? "page" : undefined}
                data-folder-menu-link
                className="focus-visible:outline-focus flex min-h-11 items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-[var(--windows-taskbar-hover)] focus-visible:outline-3 focus-visible:outline-offset-1 motion-reduce:transition-none"
              >
                <span data-apple-launcher-icon className="-mx-1 scale-75">
                  <FinderFolderIcon />
                </span>
                <span data-ubuntu-launcher-icon>
                  <UbuntuFolderIcon className="h-5 w-6 shrink-0" />
                </span>
                <span data-windows-launcher-icon>
                  <WindowsFolderIcon className="h-5 w-6 shrink-0" />
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            ))}
          </div>
        </section>

        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </p>
      </div>
    </AppleDesktopContext.Provider>
  );
}
