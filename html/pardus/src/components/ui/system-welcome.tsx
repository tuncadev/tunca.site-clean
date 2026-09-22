"use client";

import { useLayoutEffect, useRef } from "react";
import type { LocaleSwitcherMessages } from "@/components/ui/locale-switcher";
import { LocaleSwitcher } from "@/components/ui/locale-switcher";
import type { PaletteSwitcherMessages } from "@/components/ui/palette-switcher";
import { PaletteSwitcher } from "@/components/ui/palette-switcher";
import { applySystemTheme } from "@/components/ui/system-theme-switcher";
import { SystemThemeIcon } from "@/components/ui/system-theme-icon";
import type { AppPathname } from "@/i18n/metadata";
import type { AppLocale } from "@/i18n/routing";
import {
  isAvailableSystemThemeId,
  type AvailableSystemThemeId,
  type SystemThemeId,
} from "@/lib/system-themes";
import { systemWelcomeCompleteValue, systemWelcomeStorageKey } from "@/lib/system-welcome";

export type SystemWelcomeMessages = {
  eyebrow: string;
  dialogTitle: string;
  titleBefore: string;
  titleAfter: string;
  description: string;
  settingsLabel: string;
  rememberNote: string;
  chooseLabel: string;
  unavailableLabel: string;
  comingSoon: string;
  systems: Record<SystemThemeId, string>;
};

type SystemWelcomeProps = {
  currentLocale: AppLocale;
  href: AppPathname;
  localeMessages: LocaleSwitcherMessages;
  paletteMessages: PaletteSwitcherMessages;
  messages: SystemWelcomeMessages;
};

const systemThemeOrder: SystemThemeId[] = ["apple", "ubuntu", "windows"];

function completeSystemWelcome(dialog: HTMLDialogElement | null) {
  document.documentElement.dataset.systemWelcome = systemWelcomeCompleteValue;
  dialog?.close();
  document.querySelector<HTMLElement>("main")?.focus();
}

export function SystemWelcome({
  currentLocale,
  href,
  localeMessages,
  paletteMessages,
  messages,
}: SystemWelcomeProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const welcomeIsComplete =
      document.documentElement.dataset.systemWelcome === systemWelcomeCompleteValue;

    if (!dialog) {
      return;
    }

    if (welcomeIsComplete) {
      return;
    }

    dialog.showModal();
  }, []);

  const chooseSystem = (systemTheme: AvailableSystemThemeId) => {
    applySystemTheme(systemTheme, true);

    try {
      window.localStorage.setItem(systemWelcomeStorageKey, systemWelcomeCompleteValue);
    } catch {
      // The choice still applies for this page view when storage is unavailable.
    }

    completeSystemWelcome(dialogRef.current);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="system-welcome-title"
      aria-describedby="system-welcome-description"
      data-system-welcome-dialog
      className="system-welcome fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto border-0 p-0"
      onCancel={(event) => event.preventDefault()}
    >
      <div className="system-welcome-stage relative z-10 flex min-h-dvh items-center justify-center px-4 py-8 sm:px-8">
        <section className="system-welcome-panel relative isolate w-full max-w-3xl overflow-hidden rounded-[1.75rem] border border-[var(--welcome-line)] shadow-[0_2.5rem_7.5rem_rgb(0_0_0/48%)]">
          <div className="relative z-10 border-b border-[var(--welcome-line)] px-5 py-4 sm:px-8">
            <p className="font-mono text-[0.68rem] tracking-[0.18em] text-[var(--welcome-accent)] uppercase">
              {messages.eyebrow}
            </p>
          </div>

          <div className="relative z-10 px-5 py-7 sm:px-8 sm:py-9">
            <div className="mx-auto max-w-2xl text-center">
              <h2 id="system-welcome-title" className="sr-only">
                {messages.dialogTitle}
              </h2>
              <p
                aria-hidden="true"
                className="font-display text-[clamp(2rem,6vw,3.75rem)] leading-[0.98] font-semibold tracking-[-0.035em]"
              >
                {messages.titleBefore}
              </p>
            </div>

            <div className="mx-auto mt-5 grid max-w-2xl grid-cols-3 gap-2 sm:mt-6 sm:gap-4">
              {systemThemeOrder.map((systemTheme) => {
                const available = isAvailableSystemThemeId(systemTheme);
                const systemName = messages.systems[systemTheme];
                const accessibleLabel = available
                  ? messages.chooseLabel.replace("{system}", systemName)
                  : messages.unavailableLabel.replace("{system}", systemName);

                return (
                  <button data-track="pardus.system-welcome.button-1" data-track-item={systemTheme}
                    key={systemTheme}
                    type="button"
                    disabled={!available}
                    aria-label={available ? accessibleLabel : undefined}
                    aria-describedby={!available ? "windows-coming-soon" : undefined}
                    data-welcome-system={systemTheme}
                    onClick={
                      available
                        ? () => chooseSystem(systemTheme as AvailableSystemThemeId)
                        : undefined
                    }
                    className="group/system-persona focus-visible:outline-focus relative flex min-h-28 flex-col items-center justify-center gap-2.5 rounded-2xl border border-[var(--welcome-line)] bg-[var(--welcome-choice)] px-2 py-3 text-[var(--welcome-text)] transition-[background-color,border-color,transform] duration-200 hover:-translate-y-1 hover:border-[var(--welcome-line-strong)] hover:bg-[var(--welcome-choice-hover)] focus-visible:outline-3 focus-visible:outline-offset-3 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 motion-reduce:transition-none sm:min-h-36 sm:gap-3"
                  >
                    <span className="transition-transform duration-200 group-hover/system-persona:scale-105 group-focus-visible/system-persona:scale-105 motion-reduce:transition-none">
                      <SystemThemeIcon
                        systemTheme={systemTheme}
                        brandColor
                        className="system-persona-icon size-11 transition-[filter,opacity] duration-200 motion-reduce:transition-none sm:size-14"
                      />
                    </span>
                    <span translate="no" className="font-sans text-sm font-semibold sm:text-base">
                      {systemName}
                    </span>
                    {!available ? (
                      <span
                        id="windows-coming-soon"
                        className="font-mono text-[0.58rem] tracking-[0.12em] text-[var(--welcome-quiet)] uppercase sm:text-[0.65rem]"
                      >
                        {messages.comingSoon}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <p
              aria-hidden="true"
              className="font-display mt-5 text-center text-[clamp(2rem,6vw,3.75rem)] leading-[0.98] font-semibold tracking-[-0.035em]"
            >
              {messages.titleAfter}
            </p>

            <p
              id="system-welcome-description"
              className="mx-auto mt-4 max-w-xl text-center text-sm leading-6 text-[var(--welcome-muted)] sm:text-base"
            >
              {messages.description}
            </p>

            <p className="mt-4 text-center text-xs leading-5 text-[var(--welcome-quiet)]">
              {messages.rememberNote}
            </p>
          </div>

          <div className="system-welcome-footer relative z-10 flex flex-col gap-3 border-t border-[var(--welcome-line)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-[var(--welcome-quiet)] uppercase">
              {messages.settingsLabel}
            </p>
            <div className="system-welcome-settings flex w-full min-w-0 flex-col items-start gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-1">
              <LocaleSwitcher currentLocale={currentLocale} href={href} messages={localeMessages} />
              <span
                className="h-px w-full shrink-0 bg-[var(--welcome-line)] sm:mx-1 sm:h-7 sm:w-px"
                aria-hidden="true"
              />
              <PaletteSwitcher messages={paletteMessages} />
            </div>
          </div>
        </section>
      </div>
    </dialog>
  );
}
