import { cn } from "@/lib/cn";

export function UbuntuFolderIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 40" className={cn("h-10 w-12", className)} aria-hidden="true">
      <defs>
        <linearGradient id="ubuntu-folder-paper" x1="24" y1="7" x2="24" y2="36">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#d9d5d2" />
        </linearGradient>
      </defs>
      <path
        d="M3.5 11A4.5 4.5 0 0 1 8 6.5h10l4 4h18A4.5 4.5 0 0 1 44.5 15v16.5A4.5 4.5 0 0 1 40 36H8a4.5 4.5 0 0 1-4.5-4.5Z"
        fill="#b9b5b2"
        stroke="#ffffff"
        strokeOpacity="0.82"
      />
      <path
        d="M4 15h40v16.5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z"
        fill="url(#ubuntu-folder-paper)"
        stroke="#aaa5a1"
        strokeWidth="0.7"
      />
      <path d="M7 18h34" stroke="#ffffff" strokeLinecap="round" strokeOpacity="0.9" />
    </svg>
  );
}
