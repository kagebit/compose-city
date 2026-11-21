## 2026-11-15 · La landing de kage se construye antes que la demo, dentro de compose-city
- **Decisión:** este repo arranca con la landing de kage (hero, frase grande, problema, aviso al móvil, instalar, FAQ, footer). La demo de la ciudad isométrica no existe todavía.
- **Motivo:** kagebit pidió la landing de kage ahora y dejar Compose City para después; la spec dice que la landing de kage ES Compose City, así que hacerla aquí evita tener dos landings.
- **Consecuencia sobre `_hq/design/compose-city-direction.md`:** el hero de la dirección es la ciudad viva. Mientras no exista, el hero muestra la salida de `kagectl scan` del ejemplo "Homelab con problemas" y el Modo Intruso actúa sobre esa terminal. Cuando llegue la ciudad, ocupa el lugar de la terminal en `.stage` y el resto del hero no cambia. El CTA pasa entonces a "Try the demo / Probar demo".
- **Nada del MVP HTML** se ha copiado: ni estructura ni estética (decisión de kagebit en `_hq/DECISIONS.md`).
