# Custom login / registration design studies

Proposal ID: `66107c9a-17c4-4a92-b0b7-1c29a9924cc3`.

Source: `html/static/upwork/proposal/66107c9a-17c4-4a92-b0b7-1c29a9924cc3/`.
The standard `pnpm build` in `html` copies this directory into the site's static output. The owner authorized publication on 2026-09-23 through the existing master-branch artifact deployment. The public gallery and template pages do not require a proposal database record; private proposal records remain specific to each environment and are not transferred by deployment.

The proposal root is a gallery. Five separate entrypoints use a shared form renderer and original vector artwork, with different layouts and brand styles:

| Page  | Direction     | Store type            |
| ----- | ------------- | --------------------- |
| `v1/` | Forme         | Furniture and objects |
| `v2/` | Fieldwork     | Outdoor equipment     |
| `v3/` | Other Skin    | Skincare              |
| `v4/` | Sunday Supply | Coffee                |
| `v5/` | Mono          | Audio equipment       |

Each template supports `#login`, `#register`, `#lost-password`, `#reset-password`, and `#verify`. The top toolbar changes direction, light/dark appearance, and one of eight named palettes. Only appearance preferences are saved to localStorage, independently for each template. Account fields remain in the form only and are cleared on submission or screen changes. Submission shows explicitly labelled preview states; it does not authenticate, create accounts, submit data, reset real passwords, or send emails.

All assets are local. Product illustrations are original SVG markup in `artwork.js`; Space Grotesk is reused from the existing project with its OFL license. Brands are fictional design concepts, not claims about the client's store. Screens use no external fonts, trackers, image services, or CDN dependencies and carry `noindex,nofollow` metadata.

Each storefront has eight distinct curated colours (40 choices across the five templates): furniture earth tones, outdoor utility colours, soft skincare colours, warm coffee-shop colours, and cool audio finishes. Each colour palette defines coordinated light and dark body backgrounds, form surfaces, primary and secondary text, borders, accents, and illustration backgrounds. Template-specific layouts and typography stay intact; brand CSS does not override the selected palette. Uploaded images retain their original colours.

Each template's Upload image control replaces its illustration with a local PNG, JPEG, WebP, GIF, or AVIF (up to 20 MB), fitted without cropping. Images use temporary browser object URLs only: no upload request, localStorage, sessionStorage, or database write. The image remains while switching account screens, colours, or light/dark mode, and clears on refresh or page navigation. Restore illustration returns the original artwork. Replacement and page exit revoke object URLs; failed image decoding preserves the previous artwork. After a successful selection, Use as background places the image behind the illustration/editorial column in every template, regardless of whether it is on the left or right. The form column is never the target. The illustration section remains the target on stacked mobile layouts. Backgrounds use a centred cover crop with a theme-aware readability overlay; unchecking returns the uncropped inline image. Restore and page exit clear both modes. Replacing the image preserves the checkbox choice.

A five-step Demo tour automatically introduces the shared controls once per browser tab, across all five designs. Its only sessionStorage value is a seen flag. The tour dims everything except the current control and a guide card, in this order: image picker, colour palettes, light/dark switch, account screens, design selector. Highlighted controls remain interactive. Next, Back, Skip, Close, Escape, and keyboard focus cycling are supported; the spotlight follows scrolling and resizing. The Demo tour button beside Upload image replays it. Browser acceptance should include the first visit, replay, dismissal, mobile placement, keyboard navigation, and using highlighted controls.

The owner performs browser and functional acceptance. Review desktop/mobile layouts, all five form states, keyboard navigation, password visibility and confirmation, and palette/light/dark combinations. A static build does not validate WooCommerce hooks, registration fields, email verification, reset delivery, or browser compatibility. Those require the later WordPress integration task and the client's actual store context.
