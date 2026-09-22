// Public destinations shared by both themes. Never read private account credentials here.
const publicProfiles = [
  { label: "Instagram", url: "https://www.instagram.com/strangedenial" },
  { label: "Facebook", url: "https://www.facebook.com/strangedenial" },
  { label: "GitHub", url: "https://github.com/tuncadev" },
];

export function getContact() {
  const email = process.env.PORTFOLIO_EMAIL?.trim();
  const upwork = process.env.PORTFOLIO_UPWORK_URL?.trim();
  let upworkUrl: string | undefined;
  if (upwork) {
    try { const url = new URL(upwork); if (url.protocol === "https:" && (url.hostname === "www.upwork.com" || url.hostname === "upwork.com")) upworkUrl = url.href; } catch { /* Leave invalid destinations unrendered. */ }
  }
  return { profiles: publicProfiles, email: email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined, upworkUrl };
}
