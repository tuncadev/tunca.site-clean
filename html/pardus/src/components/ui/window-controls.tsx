import type { ReactNode } from "react";

export function WindowControls({
  closeControl,
  maximizeControl,
  minimizeControl,
}: {
  closeControl?: ReactNode;
  maximizeControl?: ReactNode;
  minimizeControl?: ReactNode;
}) {
  return (
    <span
      className="inline-flex items-center gap-1"
      aria-hidden={closeControl || minimizeControl || maximizeControl ? undefined : "true"}
      data-window-controls
    >
      {closeControl ?? (
        <span
          aria-hidden="true"
          data-window-control="close"
          className="size-3 rounded-full border border-black/15 bg-[#ff5f57] shadow-[inset_0_0_0_0.5px_rgb(255_255_255/18%)]"
        />
      )}
      {minimizeControl ?? (
        <span
          data-window-control="minimize"
          className="size-3 rounded-full border border-black/15 bg-[#febc2e] shadow-[inset_0_0_0_0.5px_rgb(255_255_255/18%)]"
        />
      )}
      {maximizeControl ?? (
        <span
          aria-hidden="true"
          data-window-control="maximize"
          className="size-3 rounded-full border border-black/15 bg-[#28c840] shadow-[inset_0_0_0_0.5px_rgb(255_255_255/18%)]"
        />
      )}
    </span>
  );
}
