# Proposed responsive design system

## Current styling observed in source

| Source | Existing approach | Concrete conflict or maintenance cost |
|---|---|---|
| `src/app/layout.tsx`, `src/app/globals.css`, `postcss.config.mjs` | Root layout loads Inter, Playfair Display and JetBrains Mono via Next fonts. Tailwind v4 imports into globals and maps theme tokens with `@theme inline`. CSS also assigns font families directly on `:root`. | The same semantic family can resolve through a Next font variable or a literal family name. |
| `src/app/template.css` | Imported after globals. Repeats root/light/dark variables, resets, containers, grids and navigation, and imports Google fonts separately. | Both files declare `--brand-secondary`. Globals sets light mode to `#00AEEF`, template sets it to `#0069f9`. Source order and route styles can determine the result. |
| `src/app/{article,pricing,why-us,how-it-works,faqs}/*.css` | Route styles contain broad selectors and copied responsive rules, including 480, 600, 768 and 1024px. Template also uses 992px. | The rules can affect shared components beyond their apparent route scope. The 992/1024 transition needs one deliberate layout choice. |
| `src/app/featured/page.tsx`, `press-releases/page.tsx`, `pricing/page.tsx`, shared Header/Footer | Tailwind utilities coexist with global component classes and inline JSX. The featured listing uses `pt-24 pb-16` and sets top/bottom padding inline to 60/80px. Pricing repeats inline card borders, colours and spacing. | Inline declarations override utility spacing. A shared token change cannot reach repeated hardcoded values. |

## Proposed tokens derived from the existing palette

| Role | Source value and proposed use |
|---|---|
| Surface and typography | White `#FFFFFF`, secondary surface `#F5F7FA`, main text `#222831`, muted text `#5C6777`, strong `#0B1B3A`, border `#D9DEE7`. Retain light mode for launch; validate any later dark theme independently. |
| Brand and actions | Deep navy `#07142E`, royal/primary `#0057FF`, hover `#0040D0`, electric `#00AEEF`. Reserve electric for decoration unless a specific pairing passes contrast. Keep secondary resolution as an explicit owner choice between the two existing values. |
| Type | Display = Playfair Display → Georgia → serif. Body = Inter → system sans. Mono = JetBrains Mono → monospace for operational IDs/times. Existing base is 16px, body line-height 1.6, heading line-height 1.15. Proposal: use 1rem form text, existing 1.05rem reading text and fluid headings with sensible mobile wrapping. |
| Spacing and shape | Derive 4, 8, 16, 24, 32, 48 and 64px from the existing 8px base. Existing radii 8/16/24px and pill 9999px. Use 8px for controls, 16px for grouped surfaces, 24px only where already appropriate. |
| Motion | Existing fast/normal/slow durations 150/250/400ms. Prefer native, brief feedback and disable decorative animation when reduced motion is requested. |
| Width and grid | Preserve 1200px max container and 24px standard gutters. Proposed mobile gutters 16px. At 1280px the centred container has 40px outer margins before inner padding. Wireframes use greyscale, system fonts and schematic images so the review focuses on form, hierarchy and content. |

## Proposed responsive layout

| Viewport | Grid and behaviour |
|---|---|
| Under 768px, reference 390px | Four conceptual columns, 16px gutter, content spans all four. Filters/disclosures and editor steps stay ahead of the content. Cards in one column. Table cells wrap or become labelled rows. Nav collapses. |
| 768–1023px | Eight columns, 24px gutters. Two-up cards or stacked workspace if compare/editor columns would become too narrow. |
| From 1024px, reference 1280px | Twelve columns, 1200px container. Reading/discovery feature plus sidebar use approximately 8/4. Editor steps and form use 3/9. A revision comparison gives equal width to old/new content. Keep reading lines around 60–75 characters. |

Treat 480/600px refinements and 992px behaviour as existing exceptions to review. Only introduce a breakpoint where the content stops working. One responsive HTML file represents both target widths.

## Component contracts

| Component | Anatomy and required behaviour |
|---|---|
| Release card | Title link, summary, company, category/place, publication date, separate bookmark button. Preserve independent link and button targets. |
| Filter bar | Accessible names for keyword, industry, region, date range and sort. Apply/Clear, result count and removable active filters. Preserve URL on retry, restore focus after mobile disclosure. |
| Bookmark | Save article (unpressed), authentication required, Saving… (busy), Saved (pressed), Removing… (busy), confirmed unsaved, failed save/unsave with Retry and previous pressed state, unavailable article. Name includes the article. Confirm from the server. |
| Status badge | Consistent text for Draft, Submitted, In Review, Changes Requested, Resubmitted, Approved, Scheduled, Published, Rejected and Withdrawn/Unpublished. Distinct label per state and optional icon with accessible text. Display approval revision and schedule separately. |
| Form fields | Persistent label, optional hint, required indicator, associated inline error and summary linking to invalid fields. Preserve valid input on failure. Rights/consent controls link to approved copy; use [Legal copy – pending approval] until reviewed. |
| Data table | Caption, real header cells and row actions named for the record. Keep heading/context on narrow screens. Review tables show version and assignment; default reader management shows aggregate counts only. |
| Toast and saved-state indicator | Local, persistent state for Saved, Saving…, Save failed with Retry. Use a polite status announcement for confirmed completion. A transient toast alone is insufficient for required action. |
| Loading, empty, error, unauthorised and unavailable blocks | Skeleton or progress label, meaningful empty-state action, Retry with inputs intact, safe sign-in/denial, generic unavailable object for unknown/private IDs. Never briefly render private content while checking access. |
| Modal/confirmation | Name action and affected record. Include consequences, reason when required, confirm and cancel. Focus the dialog, contain focus, support Escape before submission and return focus to the invoker. Use a full-width sheet at 390px if needed. |
| Dates and publication receipt | Store UTC. Display Pacific/Auckland by default, including NZST/NZDT and explicit offset when scheduling. A receipt shows live URL, publish time, status, categories and newsroom link. |

## Accessibility target

Recommend **WCAG 2.2 AA** for the implemented site and panels. Test with keyboard, screen reader, zoom, 320px reflow and both target widths. Use landmarks, a skip link, one descriptive main heading and logical DOM order. Provide visible focus that remains unobscured, explicit labels and text for each error/status. Check normal text at 4.5:1, large text at 3:1 and meaningful UI boundaries/focus indicators at 3:1 against adjacent colours. Use at least the AA target-size rule and aim for 44px interactive targets where space allows. Respect reduced motion and keep focus through validation, modal closure and list refresh. The wireframes illustrate these behaviours and carry no conformance claim. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Consolidation recommendation

Inventory computed styles across the existing routes before any future changes. Select one authoritative set of CSS custom properties, bind Tailwind semantic aliases to those properties and load each font once. Move repeated global/inline declarations into scoped layout and component recipes one component at a time. Retain utilities for local layout and reserve inline values for genuine runtime data. Compare screenshots, keyboard order and contrast at 390px, intermediate widths and 1280px before retiring a duplicated declaration. No application stylesheet changes form part of Phase 1.
