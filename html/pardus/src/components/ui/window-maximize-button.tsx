"use client";

type WindowMaximizeButtonProps = {
  label: string;
  maximized: boolean;
  onToggleMaximize: () => void;
  target: string;
};

export function WindowMaximizeButton({
  label,
  maximized,
  onToggleMaximize,
  target,
}: WindowMaximizeButtonProps) {
  return (
    <button data-track="pardus.window-maximize-button.button-1"
      type="button"
      onClick={onToggleMaximize}
      aria-label={label}
      title={label}
      data-window-maximize={target}
      data-window-maximized={maximized ? "true" : "false"}
      className="group/maximize focus-visible:outline-focus grid size-7 place-items-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-2"
    >
      <span className="relative grid size-3 place-items-center rounded-full border border-black/15 bg-[#28c840] shadow-[inset_0_0_0_0.5px_rgb(255_255_255/18%)]">
        <span
          aria-hidden="true"
          className="size-1.5 text-black/55 opacity-0 transition-opacity duration-150 group-hover/maximize:opacity-100 group-focus-visible/maximize:opacity-100 motion-reduce:transition-none"
        >
          {maximized ? "◆" : "↗"}
        </span>
      </span>
    </button>
  );
}
