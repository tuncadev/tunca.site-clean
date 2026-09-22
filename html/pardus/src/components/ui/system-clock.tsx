"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";

function subscribeToClock(onStoreChange: () => void) {
  const interval = window.setInterval(onStoreChange, 1_000);

  return () => window.clearInterval(interval);
}

function getClockSnapshot() {
  return Math.floor(Date.now() / 1_000);
}

export function SystemClock({
  mode,
  className,
}: {
  mode: "ubuntu" | "windows";
  className?: string;
}) {
  const timestamp = useSyncExternalStore(subscribeToClock, getClockSnapshot, () => 0);

  if (!timestamp) {
    return <time className={className} />;
  }

  const date = new Date(timestamp * 1_000);
  const locale = document.documentElement.lang;

  if (mode === "windows") {
    return (
      <time
        className={cn("flex flex-col items-end text-[0.625rem] leading-3 tabular-nums", className)}
      >
        <span>
          {new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(date)}
        </span>
        <span>
          {new Intl.DateTimeFormat(locale, { month: "2-digit", day: "2-digit" }).format(date)}
        </span>
      </time>
    );
  }

  return (
    <time className={cn("absolute left-1/2 -translate-x-1/2 tabular-nums", className)}>
      {new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date)}
    </time>
  );
}
