"use client";

type WindowCloseButtonProps = {
  label: string;
  onClose: () => void;
  target: string;
};

export function WindowCloseButton({ label, onClose, target }: WindowCloseButtonProps) {
  return (
    <button data-track="pardus.window-close-button.button-1"
      type="button"
      onClick={onClose}
      aria-label={label}
      title={label}
      data-window-close={target}
      className="group/close focus-visible:outline-focus grid size-7 place-items-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-2"
    >
      <span className="relative grid size-3 place-items-center rounded-full border border-black/15 bg-[#ff5f57] shadow-[inset_0_0_0_0.5px_rgb(255_255_255/18%)]">
        <span
          aria-hidden="true"
          className="text-[0.55rem] leading-none font-semibold text-black/55 opacity-0 transition-opacity duration-150 group-hover/close:opacity-100 group-focus-visible/close:opacity-100 motion-reduce:transition-none"
        >
          ×
        </span>
      </span>
    </button>
  );
}
