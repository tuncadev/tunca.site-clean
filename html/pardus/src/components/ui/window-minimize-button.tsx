"use client";

type WindowMinimizeButtonProps = {
  label: string;
  onMinimize: () => void;
  target: string;
};

export function WindowMinimizeButton({ label, onMinimize, target }: WindowMinimizeButtonProps) {
  return (
    <button data-track="pardus.window-minimize-button.button-1"
      type="button"
      onClick={onMinimize}
      aria-label={label}
      title={label}
      data-window-minimize={target}
      className="group/minimize focus-visible:outline-focus grid size-7 place-items-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-2"
    >
      <span className="relative grid size-3 place-items-center rounded-full border border-black/15 bg-[#febc2e] shadow-[inset_0_0_0_0.5px_rgb(255_255_255/18%)]">
        <span
          aria-hidden="true"
          className="h-px w-1.5 rounded-full bg-black/55 opacity-0 transition-opacity duration-150 group-hover/minimize:opacity-100 group-focus-visible/minimize:opacity-100 motion-reduce:transition-none"
        />
      </span>
    </button>
  );
}
