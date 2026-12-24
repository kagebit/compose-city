# Contexto de compose-city

## Qué es
La landing y la demo pública de kage, en el navegador. Desktop-first, EN en `/` y ES en `/es/`. Spec: `../_hq/specs/compose-city.md`. Diseño: `../_hq/design/compose-city-direction.md`. Plan: `docs/superpowers/plans/2026-11-16-compose-city-v1.md`.

## Estado (2026-11-16)
`v1.0.0`. Hecho todo el alcance v1 de la spec, incluido lo que la spec ponía en v1.1 (tarjeta, compartir y simulación del móvil).

## Arquitectura
- `src/lib/` motor (compose, ip, rules, scan, fix, share, card). `src/scene/` ciudad (layout puro + Three.js). `src/scripts/app.ts` cableado del DOM. `src/components/Landing.astro` la página; `Story.astro` + `src/scripts/story.ts` la historia con scroll (`src/scene/story.ts` es su guion) y `CityFlat.astro` la ciudad en SVG para móvil, sin WebGL o sin JavaScript. `src/i18n.ts` textos EN/ES.
- `src/rules/rules.json` lo genera `npm run sync` desde `../kage/rules/rules.yaml`; nunca se edita a mano.

## Comandos
`npm run sync` · `npm test` · `npm run e2e` · `npx astro check` · `npm run build` · `node scripts/poster.mjs` (con el preview en marcha) · `scripts/gen-parity.sh` (con el binario kagectl compilado).

## Verificación al cerrar v1.0.0
Ver `../_hq/HANDOFF.md`. Lighthouse en `docs/lighthouse/`, capturas en `docs/screenshots/`.

## Deuda y límites
- Si cambia `rules.yaml` o el parser de kage: `npm run sync`, `scripts/gen-parity.sh`, `npm test`.
- El arreglo no reescribe puertos en sintaxis larga.
- Sin desplegar; sin dominio; sin hreflang.
- El móvil de la sección v0.2 no usa el kit de stageshow (React).

## Landing 1.2.0 (2026-11-16)
- Hero terminal text comes from `src/terminal/homelab.{en,es}.txt`, written by `scripts/gen-terminal.sh` from the kagectl binary. Never edit them by hand; `test/terminal.test.ts` fails if they drift from the web scan.
- Scroll effects are CSS only (`animation-timeline`), inside `@supports` and `prefers-reduced-motion: no-preference`. Write `animation-timeline` in a separate, more specific rule than the `animation` shorthand: the CSS minifier merges them into one shorthand that Chromium rejects.
- Lighthouse SEO is 91 because the CSP (`connect-src 'none'`) stops Lighthouse from fetching robots.txt. Accepted: the CSP is what keeps the pasted file in the browser.

## Modern Web Guidance audit (branch chore/modern-web-guidance, 2026-11-16, not merged)
- Landing audited against the offline copy of Google Chrome's guides (skill `modern-web-guidance`). What was applied and what was deliberately not: `docs/modern-web-guidance-audit.md`.
- Mobile Lighthouse is bimodal (100 with LCP 1.1 s, or 95-96 with LCP 2.8-3.0 s) on main (2 slow of 10 runs) and on the branch (4 of 10); cause not investigated.
- Landmarks: `<main id="main">` is in `Landing.astro`, `Base.astro` only has the header and the slot.
