import { SystemClock } from "@/components/ui/system-clock";
import { UbuntuFolderIcon } from "@/components/ui/ubuntu-folder-icon";

export type UbuntuTopPanelMessages = {
  activities: string;
  fileManagerName: string;
};

export function UbuntuTopPanel({ messages }: { messages: UbuntuTopPanelMessages }) {
  return (
    <div
      data-ubuntu-top-panel
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-50 h-7 items-center justify-between px-3 font-sans text-[0.6875rem] font-medium text-white"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span>{messages.activities}</span>
        <span className="h-3 w-px bg-white/25" />
        <span className="flex min-w-0 items-center gap-1.5">
          <UbuntuFolderIcon className="h-4 w-5" />
          <span className="truncate">{messages.fileManagerName}</span>
          <span className="text-[0.55rem]">▾</span>
        </span>
      </div>
      <SystemClock mode="ubuntu" />
      <div className="flex items-center gap-2.5 text-white/90">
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
        <svg viewBox="0 0 20 20" className="size-3.5 fill-none stroke-current">
          <path d="M10 2.8v6.5m-4.6-4a7 7 0 1 0 9.2 0" strokeLinecap="round" strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  );
}
