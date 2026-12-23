# compose-city: revisión de README antes de publicar

Revisado el 2026-12-23 contra el código y las pruebas locales (`main`):

- [x] `README.md` y `README.es.md` presentes, claros y sin datos personales ni rutas locales.
- [x] Reglas sincronizadas con `kage/rules/rules.yaml` (`npm run sync` sin diferencias, 10 reglas).
- [x] `LICENSE` (MIT), `NOTICE`, `THIRD_PARTY_NOTICES.md` y `public/licenses/` completos y cubiertos por tests.
- [x] Protección de despliegue (`functions/_middleware.js`, `public/_headers`, `deploy/viewer-*.js`, `scripts/obfuscate.mjs`) y `SITE_URL` (`canonical`, `hreflang`, `og:image`) probados.
- [ ] Al publicar: enlazar «Install kage» a la release firmada de `kagebit/kage` y subir `social-1280x640.png` en Settings → Social preview.
