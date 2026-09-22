export function getContact() {
  const email = process.env.PORTFOLIO_EMAIL?.trim();
  const upwork = process.env.PORTFOLIO_UPWORK_URL?.trim();
  let upworkUrl: string | undefined;
  if (upwork) {
    try { const url = new URL(upwork); if (url.protocol === "https:" && (url.hostname === "www.upwork.com" || url.hostname === "upwork.com")) upworkUrl = url.href; } catch { /* Leave invalid destinations unrendered. */ }
  }
  return { email: email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined, upworkUrl };
}
