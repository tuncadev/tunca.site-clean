# Tunca portfolio

Full experience selector with Pardus and Simple for tunca.site.

Use Node 26 and pnpm 11.25.0. Install with `pnpm install --frozen-lockfile` in each of `html`, `html/pardus`, `html/simple`, and `deployment/runtime`. Run `pnpm build` or `pnpm dev` from `html`. Local case editing is available during development; canonical content is in `cases/`.

Pushes and merged PRs to master deploy automatically. Open PRs build only. See [deployment details](deployment/README.md) for hosting, secrets, recovery and owner acceptance. The reference workspace at `tunca.development/html` is separate; no automatic synchronization is installed.
