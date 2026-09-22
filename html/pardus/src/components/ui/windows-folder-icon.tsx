import { cn } from "@/lib/cn";

export function WindowsFolderIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 40" className={cn("h-10 w-12", className)} aria-hidden="true">
      <path
        d="M3.5 10A4.5 4.5 0 0 1 8 5.5h10.4l4 4H40a4.5 4.5 0 0 1 4.5 4.5v17.5A4.5 4.5 0 0 1 40 36H8a4.5 4.5 0 0 1-4.5-4.5Z"
        fill="var(--windows-folder-back, #e9a928)"
        stroke="var(--windows-folder-line, #a86d00)"
        strokeWidth="0.7"
      />
      <path
        d="M4 15h40v16.5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z"
        fill="var(--windows-folder-front, #f7c948)"
      />
      <path d="M7 18h34" stroke="#fff" strokeLinecap="round" strokeOpacity="0.38" />
    </svg>
  );
}
