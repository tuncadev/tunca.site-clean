"use client";

import { createContext, type ReactNode, use, useCallback, useMemo, useState } from "react";
import type { WorkspacePageId } from "@/content/pages";

type WorkspaceFoldersContextValue = {
  openFolderIds: ReadonlySet<WorkspacePageId>;
  isWorkspaceWindowMaximized: boolean;
  closeFolder: (pageId: WorkspacePageId) => void;
  openFolder: (pageId: WorkspacePageId) => void;
  restoreWorkspaceWindowSize: () => void;
  toggleWorkspaceWindowMaximized: () => void;
};

const WorkspaceFoldersContext = createContext<WorkspaceFoldersContextValue | null>(null);

export function WorkspaceFoldersProvider({
  children,
  initialPageIds,
}: {
  children: ReactNode;
  initialPageIds: WorkspacePageId[];
}) {
  const [openFolderIds, setOpenFolderIds] = useState<ReadonlySet<WorkspacePageId>>(
    () => new Set(initialPageIds),
  );
  const [isWorkspaceWindowMaximized, setIsWorkspaceWindowMaximized] = useState(false);
  const closeFolder = useCallback((pageId: WorkspacePageId) => {
    setOpenFolderIds((current) => {
      if (!current.has(pageId)) return current;

      const next = new Set(current);
      next.delete(pageId);
      return next;
    });
  }, []);
  const openFolder = useCallback((pageId: WorkspacePageId) => {
    setOpenFolderIds((current) => {
      if (current.has(pageId)) return current;

      return new Set([...current, pageId]);
    });
  }, []);
  const restoreWorkspaceWindowSize = useCallback(() => {
    setIsWorkspaceWindowMaximized(false);
  }, []);
  const toggleWorkspaceWindowMaximized = useCallback(() => {
    setIsWorkspaceWindowMaximized((current) => !current);
  }, []);
  const value = useMemo(
    () => ({
      openFolderIds,
      isWorkspaceWindowMaximized,
      closeFolder,
      openFolder,
      restoreWorkspaceWindowSize,
      toggleWorkspaceWindowMaximized,
    }),
    [
      closeFolder,
      isWorkspaceWindowMaximized,
      openFolder,
      openFolderIds,
      restoreWorkspaceWindowSize,
      toggleWorkspaceWindowMaximized,
    ],
  );

  return <WorkspaceFoldersContext value={value}>{children}</WorkspaceFoldersContext>;
}

export function useWorkspaceFolders() {
  const context = use(WorkspaceFoldersContext);

  if (!context) {
    throw new Error("Workspace folder controls must be used inside WorkspaceFoldersProvider");
  }

  return context;
}
