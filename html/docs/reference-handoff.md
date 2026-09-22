# HTML design reference handoff

This workspace adapts Maruderm HTML's reusable EJS components, isolated section styles, separate behavior/data and faithful downstream conversion workflow for the Tunca portfolio.

The source was inspected at `/home/strangedenial/Hosting/maruderm/maruderm.html`. Its initial design workflow also used the global `static-commerce-frontend` skill; the portfolio-specific adaptation lives in `.agents/skills/tunca-static-frontend/` here. Reference-handoff and video skills derive from the two source-local skills. Existing parent portfolio content and art-direction skills remain shared.

## Current setup

Skills, instructions, policy and an isolated pnpm Vite/EJS scaffold are installed. Thin EJS pages, shared partials, base/component CSS and a JavaScript entry form the starter. Builds validate the CSS manifest and generate a page index. No downstream synchronization or deployment is configured. No Maruderm site content or historical agent records were copied.

## Intended flow

1. Owner requests a static portfolio page; use the existing Vite/EJS scaffold.
2. Build thin pages from reusable EJS sections with separate styles, behavior and data.
3. Draw current case facts from `../../content/cases/` (relative to this document), and biography from Pardus. Avoid parallel editable copies of case records.
4. Run the applicable production build and report it. The owner performs visual and functional acceptance.
5. When conversion is requested, hand off approved structure, classes, styles, tokens, media and behavior/data contracts to the parent Next.js implementation.

## What carries across

Preserve owner-approved structure and presentation values. EJS includes become reusable React components; static behavior becomes narrowly scoped client behavior where necessary; the application continues reading its authoritative case library. Share approved assets explicitly, with their licensing and paths intact.

Document demonstration state, draft copy and media not approved for production. A build pass is not visual approval. The existing CSS allowlist and build-time validator establish portable stylesheet boundaries. Automated copying into Next.js is not implemented and requires separate scope.

## Deliberate adaptations

WordPress/WooCommerce handoff is replaced with Next.js conversion. Storefront UI and product photography are replaced with project evidence and engineering content. The source project's browser/formatter checks are replaced with the current owner's build-only verification policy. Parent Next.js skills are reused rather than copied into competing versions.
