# Landing audit against Modern Web Guidance (2026-11-16)

Source: the offline copy of Google Chrome's Modern Web Guidance (npm `modern-web-guidance` 1.0.1, guide set `2026_11_10-47b4c80e`), installed as the skill `modern-web-guidance`. Licence of the guides: CC-BY 4.0; attribution in the skill's `ATTRIBUTION.md`. Nothing was fetched from npm at run time and no CLI was executed.

Guides actually read for this audit: `html`, `performance`, `motion`, `typography`, `accessibility` (landmarks, skip links, targets, live regions: searched, not read end to end), `accordion`, `copy-button`, `scroll-progress-indicator`, `defer-rendering-heavy-content`, `efficient-background-processing`, `visually-stable-font-fallbacks`.

## Applied

| Guide | Finding | Change |
|---|---|---|
| `accessibility` (Landmarks) | The footer was inside `<main>`, so the page had no `contentinfo` landmark; seven labelled `<section>`s were exposed as regions (the guide calls `region` a last resort). | `<main>` moved into `Landing.astro` and closes before the footer. `aria-labelledby` removed from hero, problem, how, demo and phone sections. FAQ (accordion guide) and the tagline keep their names. Verified: 1 main, 1 banner, 1 contentinfo, 3 regions. |
| `copy-button` | The live region was the button itself, whose children are presentational; announcements were not reliable and a repeat could be swallowed. | Own `role="status"` element beside the button, empty until a copy and cleared after 1.6 s, no-break space on repeats. The button keeps its visible label swap. Verified by script (status text, clipboard content, repeat differs). |
| `html` (code blocks) + `accessibility` | A scrollable code block must be keyboard reachable. At 320 px the hero command scrolls (verified) with its scrollbar hidden; the fix diff scrolls on long lines. | `tabindex="0"` on `#cmd`; `tabindex="0"`, `role="region"` and `aria-label` on the diff. Focus ring drawn inside `.cmd`, which clips. |
| `performance` / `html` (below-the-fold images) | The phone still of the city was a CSS background, fetched at load on phones although it is far below the fold. | Lazy `<img>` with width/height, hidden on desktop. Verified: not requested at load on 375 px, requested when the demo nears, never on 1280 px. |
| `accordion` | FAQ items snapped open and shut. | `::details-content` slide with `interpolate-size`, only under `prefers-reduced-motion: no-preference`. Not exclusive on purpose (the guide advises against it). |

## Checked and already compliant (no change)
- `scroll-progress-indicator`: `@supports`, reduced-motion opt-in, `animation-timeline` after the shorthand, `aria-hidden`.
- `efficient-background-processing`: the WebGL city already renders on demand and pauses off screen (IntersectionObserver).
- `motion`: reduced motion opts in rather than cancelling; the terminal has a visible Pause (WCAG 2.2.2); the cursor blink stops after six cycles.
- `typography`: `clamp()` ratios under 2.5, `rem` units, `text-wrap` used on headings and lead text only.
- `html`: one `<h1>`, sequential headings, `lang`, viewport without zoom lock, buttons vs links, decorative SVG `aria-hidden`.
- `performance`: fonts preloaded with `crossorigin`, three.js code-split and loaded on idle.

## Not applied, and why
- `content-visibility: auto`: the guide itself says not to on small pages (side effects, negligible gain), and `.how` has a sticky board and named scroll timelines that would sit inside a contained subtree.
- `font-size-adjust: from-font`: CLS is already 0 with the preloaded fonts, and I could not confirm that `from-font` normalises the fallback while the web font is still loading (it reads the first available font). Not applied rather than shipped unverified.
- Invoker Commands (`command`/`commandfor`) for the copy button: only "Newly available", so it needs a click-listener fallback anyway; the plain listener is shorter.
- `execCommand` clipboard fallback: only for pages whose protocol you do not control. The Tailscale URL is plain http, where `navigator.clipboard` does not exist, so Copy shows its failure message there; HTTPS is the real fix.
- `<code>` inside the static `<pre>` blocks: needs `font: inherit` to stop the UA monospace override, for almost no gain.
- Skip link target with `tabindex="-1"` (magnifier caveat), `hreflang` alternates and a canonical URL (no domain yet), `scrollspy`, speculation rules (inline JSON would need a CSP change).
- Line heights in `rem` instead of unitless: widespread; no content is clipped, left for a deliberate pass.

## Verification (branch build in `dist-mwg`, served on another port; the :4321 server was not touched)
- `astro check` 0 errors, Vitest 111/111, Playwright 18/18 (CSP, axe on `/` and `/es/`, keyboard, reduced motion, mobile, screenshots).
- Lighthouse, one run each: mobile EN 96/100/100/92 (LCP 2.8 s), mobile ES 100/100/100/92, desktop EN and ES 100/100/100/91. Mobile EN is bimodal (100 with LCP 1.1 s, or 95-96 with LCP 2.8-3.0 s). Ten runs each: main 8 fast and 2 slow, branch 6 fast and 4 slow. At that sample the difference is not distinguishable from noise, but neutrality is not proven either; the cause of the slow mode was not investigated (it exists on main).
