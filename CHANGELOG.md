# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [SemVer](https://semver.org/).

## [1.0.0] - 2026-11-16
### Added
- In-browser check of a docker-compose file with kage's rules R1 to R10, the same score and the same grade A to F. Rules synced from kage's `rules.yaml` with schema validation (`npm run sync`).
- Parity with the kage CLI: the three reference examples plus a corpus of edge cases recorded from the kage binary.
- The city: an isometric Three.js scene, one building per service and one door per published port, with Intruder Mode. Phones get a still image instead of WebGL.
- The fix: exposed ports rewritten to `127.0.0.1` in place, with a diff and a copy button.
- Share links that keep the file in the URL fragment, and a 1200×630 PNG card.
- Landing in English and Spanish: hero, problem, phone simulation of kage v0.2 (labelled as coming), install (coming soon), FAQ.
- Content Security Policy with `connect-src 'none'` and a Playwright test that pasted text never appears in a request.
