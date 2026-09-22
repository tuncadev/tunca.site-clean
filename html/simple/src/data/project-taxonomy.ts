import type { WorkContext } from "../features/projects/types.ts";

export const capabilities: Record<string, string> = {
  "web-platforms": "Web platforms", "full-stack": "Full-stack applications", "ai-applications": "AI / LLM applications",
  "automation": "Automation", "cms": "Content systems", "commerce": "Commerce",
  "integrations": "Integrations", "desktop": "Desktop applications", "internal-tools": "Internal tools",
};
export const contexts: Record<WorkContext, string> = { client: "Client work", personal: "Personal", internal: "Internal tool", experiment: "Experiment" };

export const flagshipSlugs = ["maruderm", "nice", "checkmarx", "buildots", "payem", "quantum-machines", "epicflow"];

export function taxonomyFor(slug: string) {
  const rank = flagshipSlugs.indexOf(slug);
  return {
    // Seven client engagements explicitly identified by the owner. Other contexts remain unknown.
    context: rank >= 0 ? "client" as const : undefined,
    flagshipOrder: rank >= 0 ? rank + 1 : undefined,
  };
}
