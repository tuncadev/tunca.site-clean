export const systemWelcomeStorageKey = "pardus.system-welcome-v1";
export const systemWelcomeCompleteValue = "complete";

// Always show the system chooser on entry during frontend design, regardless of saved completion.
export const systemWelcomeInitScript = `document.documentElement.dataset.systemWelcome = "pending";`;
