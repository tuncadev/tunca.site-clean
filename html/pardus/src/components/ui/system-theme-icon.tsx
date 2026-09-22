import { useId } from "react";
import { cn } from "@/lib/cn";
import type { SystemThemeId } from "@/lib/system-themes";

type SystemThemeIconProps = {
  systemTheme: SystemThemeId;
  className?: string;
  brandColor?: boolean;
};

type SystemIconProps = {
  className: string | undefined;
  brandColor: boolean;
};

function AppleIcon({ className, brandColor }: SystemIconProps) {
  const gradientId = useId();

  return (
    <svg viewBox="0 0 24 24" className={cn("fill-current", className)} aria-hidden="true">
      {brandColor ? (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#61bb46" />
            <stop offset="0.2" stopColor="#fdb827" />
            <stop offset="0.42" stopColor="#f5821f" />
            <stop offset="0.63" stopColor="#e03a3e" />
            <stop offset="0.82" stopColor="#963d97" />
            <stop offset="1" stopColor="#009ddc" />
          </linearGradient>
        </defs>
      ) : null}
      <path
        fill={brandColor ? `url(#${gradientId})` : undefined}
        d="M15.7 3.2c-.9.1-2 .7-2.6 1.4-.6.7-1.1 1.8-.9 2.8 1 .1 2-.5 2.7-1.2.7-.8 1.1-1.9.8-3Zm3.2 12.6c-.4 1-1 2-1.7 3-.9 1.2-1.8 2.3-3.2 2.3-1.2 0-1.6-.8-3-.8s-1.9.8-3.1.8c-1.3 0-2.2-1.2-3.1-2.4-2.4-3.4-2.6-7.4-1.2-9.6 1-1.6 2.7-2.5 4.3-2.5 1.3 0 2.6.9 3.4.9.8 0 2.3-1.1 3.9-1 1.5.1 2.9.8 3.8 2-3.4 2-2.8 6.8-.2 7.3Z"
      />
    </svg>
  );
}

function UbuntuIcon({ className, brandColor }: SystemIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("fill-current", brandColor && "text-[#e95420]", className)}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="3.5" r="2" />
      <circle cx="4.6" cy="16.2" r="2" />
      <circle cx="19.4" cy="16.2" r="2" />
      <path
        d="M8.1 5.2 6.6 7.4M4.8 12.7l2.5-.5m9.4 0 2.5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function WindowsIcon({ className, brandColor }: SystemIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("fill-current", brandColor && "text-[#00a4ef]", className)}
      aria-hidden="true"
    >
      <path d="M3 4.1 10.7 3v8.2H3zm8.7-1.2L21 1.6v9.6h-9.3zM3 12.2h7.7V21L3 19.9zm8.7 0H21v10.2l-9.3-1.3z" />
    </svg>
  );
}

export function SystemThemeIcon({
  systemTheme,
  className,
  brandColor = false,
}: SystemThemeIconProps) {
  if (systemTheme === "apple") {
    return <AppleIcon className={className} brandColor={brandColor} />;
  }

  if (systemTheme === "ubuntu") {
    return <UbuntuIcon className={className} brandColor={brandColor} />;
  }

  return <WindowsIcon className={className} brandColor={brandColor} />;
}
