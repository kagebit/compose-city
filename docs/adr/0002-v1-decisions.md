## 2026-11-16 · Decisiones de Compose City v1
1. **Motor en TypeScript, no WASM de kage.** Un port del parser y las reglas de Go (`src/lib/`), sujeto a paridad con el binario de kage por tests. WASM daría paridad por construcción pero varios MB en una landing que debe cargar en < 1 s.
2. **Three.js sin R3F.** La spec dice "R3F/Three.js"; sin React la isla pesa menos y no hay otra parte de la página que necesite React.
3. **Kage como SVG sobre el lienzo.** La dirección pedía compararlo lado a lado si se hacía en 3D; usar el sprite canónico elimina el riesgo de que Kage cambie de forma.
4. **El hero es la ciudad** (supera la ADR 0001, que ponía una terminal mientras la ciudad no existía). Las demás secciones de la landing anterior se reescribieron; no se reutilizó el HTML de Fable.
5. **Móvil sin WebGL.** Por debajo de 768 px se muestra `public/city-poster.jpg` (captura de la ciudad en Modo Intruso, `scripts/poster.mjs`) con el aviso "Best on desktop"; la revisión del compose funciona igual.
6. **El kit de stageshow no se usó.** Es React; el móvil de la sección v0.2 sigue sus reglas de encuadre (dispositivo que sale por el borde inferior, palabras reales solo en lo que cuenta la historia) en HTML y CSS.
7. **Tipografías:** se mantiene la pareja de la marca (Space Grotesk + Geist + Geist Mono) aunque landing-page-design pide una sola familia: manda la marca aprobada.
8. **Sin hreflang:** no hay dominio decidido y Lighthouse exige URLs absolutas.
