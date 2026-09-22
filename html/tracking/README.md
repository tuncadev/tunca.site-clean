# Aggregate tracking foundation

The selector, Simple and Pardus share a local runtime. `pnpm build` builds the Next exports, then `scripts/prepare-tracking.mjs` generates ignored `static/tracking.js` with an allowlist of exported public page paths and authored action IDs. Vite includes it in the final site. `pnpm dev` refreshes that asset from existing exports; run the full build first on a fresh checkout.

## Collection and exclusions

The runtime starts disabled, asks the same-origin `/api/analytics/policy` endpoint, then enables only if the request is eligible. Events are sent in in-memory batches of at most 20 every 1.5 seconds and on page hide, using keepalive fetch. There are no retries or persistent event queues: totals are best-effort and may undercount closed/offline/blocked browsers. Unknown actions are not transmitted. No cookies, visitor/session IDs, fingerprints, referrers or user-entered field values are collected.

Server ingestion independently checks exclusions on every batch. Production accepts both https://tunca.site and https://www.tunca.site, but each POST must match its actual request host; other origins remain rejected. Defaults exclude localhost, *.localhost, *.local (including tunca.local), IPv4/IPv6 loopback, and an initial keyed-HMAC rule for the owner's supplied IP. The initial owner rule can be removed from the dashboard; local exclusions are permanent. Additional exact IPv4/IPv6 exclusions are managed in the authenticated Analytics page. IPv4-mapped IPv6 is normalized. Only a rule label, random rule ID and keyed hash are stored, never the submitted address. Rule IDs are configuration identifiers, not visitor identifiers. Labels cannot contain addresses. These are analytics exclusions, not website access blocks.

`ANALYTICS_ENABLED=false` disables collection. `ANALYTICS_TRUST_LOOPBACK_PROXY=true` trusts X-Real-IP only from a loopback socket peer; use this only when a local proxy overwrites that header. It is enabled in this machine's ignored root .env for its nginx configuration, and defaults to false elsewhere. Unresolvable client addresses fail closed. Never trust arbitrary forwarded headers. Production proxy configuration must be checked before enabling this option.

DNT and GPC opt out. The dashboard's browser exclusion checkbox stores only `tunca-analytics-opt-out=1` in localStorage and updates other open tabs; it carries no identifier. No exemption from consent is asserted by this implementation.

The backend loads the generated `tracking-manifest.json` from the built public directory, enforcing exact public-page and action allowlists. Missing manifests disable collection. The collector stores only daily UTC counters, not individual events or timestamps. Item tokens are discarded at ingestion. It has a global in-memory request budget with no IP rate-limit records. This bounds normal ingestion but is not a bot-proof analytics system. Existing nginx/server access logs are separate and have not been changed by this feature.

Reports live at `/<DASHBOARD_SLUG>/analytics`, behind existing owner authentication. They include 7/30/90-day totals, daily activity, pages, actions and navigation. Summary cards open a paginated breakdown with page/date filters; each row opens its daily counts. Counts, first active day and latest active day refer to the selected period (UTC), not individual visitor timestamps. The details endpoint reads existing aggregates, so historical counts are included. The build attaches page titles and a reviewed static action-label catalog from `tracking/labels.json`; no browser text or field values are collected. Repeated controls are distinguished by recorded page and destination when available, but discarded item choices cannot be reconstructed. Daily counters older than 90 UTC calendar days are removed on startup and subsequent reports/ingestion. Exclusion changes affect new requests, not historical counters. Page views are not unique visitors. Form attempts and backend-confirmed successes remain separate.

The runtime's `subscribe`, `enable`, `disable`, and `formSuccess` APIs remain available for local integration. `enable()` emits the current page view once, and enabled events are also dispatched as `tunca:track`. Form handlers must call `formSuccess(formElement)` only after confirmed delivery.

## Action identifiers

Every current public anchor/Next Link, button, form, select, input and summary in the component source has an explicit `data-track="surface.component.control-N"`. IDs are permanent labels once assigned: do not renumber them when reordering markup. New controls should receive meaningful unique IDs. Repeated components can use `data-track-item` with a public catalog key (project, theme, language or category). Never use user input, generated window IDs, names, emails, or other private values there. Buttons that navigate programmatically can declare an authored `data-track-target`; the selector buttons use this to expose their public destination without intercepting navigation.

The shared event listener handles future/dynamically rendered controls without per-element listeners. Unlabelled native controls still produce a generic `unlabelled.*` action when enabled, but should be annotated to make their counters useful. Dynamic Pardus window IDs are intentionally not captured. Add `data-track-ignore` to an element or any ancestor to exclude its interactions, including nested SVG/icon clicks. Disabled and inert controls are ignored. Labels, DOM text, aria-labels and form values are never extracted.

## Event contract (version 1)

Every event has `version`, `type`, `surface` (`selector`, `simple`, `pardus`) and canonical public `page`. It may also have the authored `action`, public `item`, safe `target`, `destination` category or previous canonical `from` page.

- `page_view`: emitted on enable, known pathname navigation, and back/forward cache restoration. Query-only changes and hydration replaceState calls do not create additional page views.
- `navigation`: in-document pathname changes via pushState, replaceState or browser back/forward, with a known `from` page. It is not a cross-visit history.
- `click`: pointer/keyboard-activated native clicks and middle-clicks. No extra key handler for Enter/Space, so native activation is not double-counted.
- `anchor_navigation`: hash changes, without recording the fragment.
- `change`: selects, checkboxes and radios, without their values.
- `control_change`: arrow/Home/End interaction on tabs, without recording arbitrary keystrokes.
- `form_start`: first focus inside an annotated form instance while enabled.
- `form_submit`: submission attempt. It is NOT proof of successful delivery.
- `form_success`: explicit `TuncaTracking.formSuccess(formElement)` call, reserved for a form handler AFTER its backend confirms success. No current public contact form sends this event.
- `filter_start` / `filter_apply`: forms marked `data-track-form-kind="filter"`, including the Simple project search. These must not be counted as contact submissions. Search terms and selected field values are not captured.

Only exported public paths are allowed; unknown/private paths are discarded. Query strings, fragments, external URLs, mailto recipients, telephone numbers, image filenames, referrers and page titles are omitted. Email, telephone, external links and internal resources only get destination categories. Full-page source-to-target click totals can be derived from a click's page and target; they do not prove the destination loaded. No cross-document linking identifier or referrer is used.

## Scope and acceptance

This implements aggregate collection, exact-IP exclusions and reports. Website blocking rules, a consent UI, mailbox receiving and storage of form submission contents remain separate features. No user-level timelines are introduced. Browser interaction/functional acceptance remains owner-led; the permitted application check is `pnpm build` in `html/`.
