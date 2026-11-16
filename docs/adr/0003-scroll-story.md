## 2026-11-16 · Historia guiada por el scroll (v1.1)
- **Decisión (kagebit):** la landing pasa a ser una experiencia 3D guiada por el scroll: una ciudad continua, el pico es «la noche cae con tu scroll y se encienden las puertas», en móvil fotogramas fijos, colores de marca. Brief: `docs/scrollcraft/BRIEF.md`.
- **Supera** la línea de `_hq/design/compose-city-direction.md` que pedía scroll normal sin secuestrarlo, y la ADR 0002 punto 4 (hero = ciudad interactiva).
- **Cómo:** `src/scene/story.ts` es una función pura del progreso de scroll (probada); `city.drive()` pinta un fotograma por estado; no hay reloj propio en la historia. Sin GSAP ni librería de scroll.
- **threejs-towers:** se tomó su idea de obra (andamio por delante de lo construido); la ciudad crece por escala en vez de por plano de corte, porque los edificios son cajas y no necesitan tapa.
- **Honestidad:** el acto del arreglo usa `fixSteps()`, que recalcula la nota real con las reglas de kage quitando avisos regla a regla; cerrar solo las puertas deja la nota en F, y así se muestra.
