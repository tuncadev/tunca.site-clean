"use client";

type WindowsExplorerControlsProps = {
  minimizeLabel: string;
  maximizeLabel: string;
  closeLabel: string;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  maximized: boolean;
  target: string;
};

export function WindowsExplorerControls({
  minimizeLabel,
  maximizeLabel,
  closeLabel,
  onMinimize,
  onToggleMaximize,
  onClose,
  maximized,
  target,
}: WindowsExplorerControlsProps) {
  return (
    <span data-windows-explorer-controls className="items-stretch self-stretch">
      <button data-track="pardus.windows-explorer-controls.button-1"
        type="button"
        onClick={onMinimize}
        aria-label={minimizeLabel}
        title={minimizeLabel}
        data-window-minimize={target}
        className="focus-visible:outline-focus grid size-11 shrink-0 place-items-center text-[var(--system-chrome-text)] transition-colors duration-150 hover:bg-[var(--windows-control-hover)] focus-visible:outline-3 focus-visible:outline-offset-[-3px] active:bg-[var(--windows-control-active)] motion-reduce:transition-none"
      >
        <span aria-hidden="true" className="h-px w-3 bg-current" />
      </button>
      <button data-track="pardus.windows-explorer-controls.button-2"
        type="button"
        onClick={onToggleMaximize}
        aria-label={maximizeLabel}
        title={maximizeLabel}
        data-window-maximize={target}
        data-window-maximized={maximized ? "true" : "false"}
        className="focus-visible:outline-focus grid size-11 shrink-0 place-items-center transition-colors hover:bg-[var(--windows-control-hover)] focus-visible:outline-3 focus-visible:outline-offset-[-3px] active:bg-[var(--windows-control-active)] motion-reduce:transition-none"
      >
        <span aria-hidden="true" className="relative size-3">
          <span className="absolute inset-0 border border-current" />
          {maximized ? (
            <span className="absolute -top-1 -right-1 size-2 border border-current bg-[var(--system-chrome)]" />
          ) : null}
        </span>
      </button>
      <button data-track="pardus.windows-explorer-controls.button-3"
        type="button"
        onClick={onClose}
        aria-label={closeLabel}
        title={closeLabel}
        data-window-close={target}
        className="focus-visible:outline-focus grid size-11 shrink-0 place-items-center transition-colors hover:bg-[#c42b1c] hover:text-white focus-visible:outline-3 focus-visible:outline-offset-[-3px] active:bg-[#a9251a] motion-reduce:transition-none"
      >
        <svg viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current" aria-hidden="true">
          <path d="m3 3 10 10M13 3 3 13" strokeLinecap="round" strokeWidth="1.2" />
        </svg>
      </button>
    </span>
  );
}
