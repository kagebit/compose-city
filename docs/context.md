# Contexto de compose-city

## Qué es
La landing y (más adelante) la demo pública de Kage. Desktop-first, EN en `/` y ES en `/es/`. Spec: `../_hq/specs/compose-city.md`. Diseño (manda): `../_hq/design/compose-city-direction.md`.

## Estado (2026-11-15)
Hecho por Fable: **la landing de kage**, una página, en los dos idiomas. Ver `docs/adr/0001-landing-before-demo.md`. La demo (editor YAML + ciudad 3D + nota + compartir) **no está empezada**.

## Arquitectura
Astro estático. `src/layouts/Base.astro` → `src/components/Landing.astro` (todas las secciones, textos EN/ES en el objeto `t`, ~40 líneas de script para el Modo Intruso y el móvil simulado). Kage sale del sprite `public/brand/kage-states.svg`; tokens en `src/styles/tokens.css` (copias de `_hq/brand/`).

## Comandos
- dev: `npm run dev` · build: `npm run build` · preview: `npm run preview`. Sin tests ni lint todavía.

## Verdad del contenido
- La terminal del hero enseña resultados reales del ejemplo "Homelab con problemas" (`_hq/arch/kage/testdata/cases/expected.json`: 28 avisos, nota F). El formato de la salida es una propuesta de diseño: la CLI no existe.
- La página dice "En desarrollo" y la sección Instalar dice "Próximamente": no hay comando de instalación inventado.
- La FAQ sale de la spec y del threat model de kage. Si cambian, hay que cambiarla.

## Lo que falta (para Sonnet, sin rediseñar)
- La demo: isla R3F/Three.js con la ciudad, parser y reglas sincronizadas desde `kage/rules/rules.yaml` (`scripts/sync-rules.mjs`), nota A–F, compartir por URL con lz-string, tarjeta PNG, test de que el YAML no sale del navegador, CSP.
- Sección del problema: hoy son 3 tarjetas; la dirección pide un diagrama.
- Fuentes autoalojadas (mismo problema que en portfolio). Tests (Vitest, Playwright), Lighthouse, axe, capturas a 768 y 1920.
- LICENSE (MIT), README EN/ES, CHANGELOG, SECURITY, TRADEMARKS, THIRD_PARTY_NOTICES.
