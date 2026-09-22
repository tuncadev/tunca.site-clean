"use client";

import { useEffect } from "react";

export function WorkspaceRenderGuard() {
  useEffect(() => {
    let releaseFrame = 0;
    const settleFrame = requestAnimationFrame(() => {
      releaseFrame = requestAnimationFrame(() => {
        document.documentElement.dataset.workspaceHydrated = "ready";
      });
    });

    return () => {
      cancelAnimationFrame(settleFrame);
      cancelAnimationFrame(releaseFrame);
    };
  }, []);

  return (
    <div data-workspace-render-guard className="workspace-render-guard" aria-hidden="true">
      <span className="workspace-render-guard-mark" />
      <span className="workspace-render-guard-spinner" />
    </div>
  );
}
