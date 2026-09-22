import { cn } from "@/lib/cn";

export function WindowsStartIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-6 fill-current", className)} aria-hidden="true">
      <path d="M2.5 3.2 11 2v9H2.5zm9.5-1.35 9.5-1.35V11H12zM2.5 12H11v9l-8.5-1.2zm9.5 0h9.5v10.5L12 21.15z" />
    </svg>
  );
}
