import type { WorkContext } from "../features/projects/types.ts";

export const capabilities: Record<string, string> = {
  "web-platforms": "Web platforms", "full-stack": "Full-stack applications", "ai-applications": "AI / LLM applications",
  "automation": "Python & automation", "cms": "WordPress & content systems", "commerce": "Commerce",
  "integrations": "Integrations", "desktop": "Desktop applications", "internal-tools": "Internal tools",
};
export const contexts: Record<WorkContext, string> = { client: "Client work", personal: "Personal", internal: "Internal tool", experiment: "Experiment" };

// Editorial overlay: only capabilities explicitly described in existing summaries.
// Client industry (especially the legacy `ai` category) is NEVER a capability source.
const assignments: Record<string, string[]> = {
  maruderm: ["web-platforms", "commerce", "integrations"],
  "baby-kangaroo": ["full-stack", "commerce", "integrations"],
  payem: ["web-platforms", "cms", "integrations"], nice: ["web-platforms", "cms"],
  checkmarx: ["web-platforms", "cms"], buildots: ["web-platforms", "cms"],
  epicflow: ["web-platforms", "cms", "integrations"], "wiki-epicflow": ["web-platforms", "cms"],
  "quantum-machines": ["web-platforms", "cms"], "nice-actimize": ["web-platforms", "cms"],
  controlmonkey: ["web-platforms", "cms"], datricks: ["web-platforms", "cms"],
  "d-fend-solutions": ["web-platforms", "cms"], "mos-editorial-platform": ["web-platforms", "cms"],
  "hzl-global": ["web-platforms"], "english-palemma-academy": ["web-platforms"],
  "qr-codes": ["full-stack"], cinetech: ["web-platforms", "integrations"],
  "pardus-portfolio": ["web-platforms", "cms"], "offshore-sailing-course": ["web-platforms"],
  "pardus-voice-assistant": ["ai-applications", "automation", "desktop"],
  "home-assistant-desktop": ["desktop", "integrations"],
  "marketing-agent": ["ai-applications", "full-stack", "internal-tools"],
  "buyer-personas-validator": ["ai-applications"], "hr-manager": ["ai-applications", "internal-tools"],
  "ik-bot": ["full-stack", "internal-tools"],
  linguistpro: ["full-stack", "ai-applications"], "catalina-learning-platform": ["full-stack", "ai-applications"],
  "product-translator": ["ai-applications", "automation"], "pdf-reader": ["automation"],
  sitepeeker: ["automation", "integrations"], "agent-control-center": ["internal-tools", "full-stack"],
  "tuncas-finances": ["full-stack"], "sailing-passage-simulator": ["ai-applications", "web-platforms"],
};
export const flagshipSlugs = ["maruderm", "nice", "checkmarx", "buildots", "payem", "quantum-machines", "epicflow"];

export function taxonomyFor(slug: string) {
  const rank = flagshipSlugs.indexOf(slug);
  return {
    capabilityIds: assignments[slug] ?? [],
    // Seven client engagements explicitly identified by the owner. Other contexts remain unknown.
    context: rank >= 0 ? "client" as const : undefined,
    flagshipOrder: rank >= 0 ? rank + 1 : undefined,
  };
}
export function technologyId(label: string): string {
  return label.toLowerCase().replace(/\./g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export function stackTechnologies(stack: string): { id: string; label: string }[] {
  return stack.split(" + ").map((label) => ({ id: technologyId(label.trim()), label: label.trim() })).filter((item) => item.label);
}
