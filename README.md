# Compose City

> See your docker-compose.yml the way an attacker does. · [Español](README.es.md)

[![Video: the compose file becomes a city, night falls, the open ports glow red and turn green one by one, from grade F to A](docs/media/demo-en.webp)](docs/media/demo-en.mp4)

<sub>14 s. Click it to open the video with sound.</sub>

**Status: v1.3.3, tagged locally. Not published yet.**

Paste a compose file and Compose City draws it as a small isometric city: one building per service, one door per published port. Switch on **Intruder Mode** and the city goes dark, leaving lit only the doors Docker opened past your firewall. You get the same grade, A to F, that the [kage](https://github.com/kagebit/kage) command line tool (private for now) gives, and the fix to copy.

The home page is one screen: your compose file, its city and the report, side by side. The scroll story lives at `/story/`: an example homelab in daylight where, as you scroll, the night falls and the only thing left lit is what an attacker sees: the ports Docker published past UFW. Then kage's real output comes in and the grade climbs from F to A as each problem is fixed. Every finding and grade on the page is kage's real result.

![Compose City landing page: the example homelab drawn as a city in daylight, with Kage asleep on a roof](docs/media/readme-hero.png)

Everything runs in your browser. The file is never uploaded.

## Demo
Not hosted yet. Run it locally (below).

## Run it
```
npm install
npm run sync      # copies and validates rules.yaml from a kage checkout in ../kage
npm run dev
```
Tests: `npm test` (Vitest: parser, rules, parity with kage, fix, share, layout) and `npm run e2e` (Playwright with Debian's `chromium`, set `CHROME_PATH` elsewhere).

## Architecture
```mermaid
flowchart LR
  rules[kage rules.yaml] -- npm run sync --> json[src/rules/rules.json]
  editor[textarea] --> scan[src/lib: parse, rules, score]
  json --> scan
  scan --> report[report + fix + share + card]
  scan --> layout[src/scene/layout.ts] --> city[src/scene/city.ts, Three.js]
```
- `src/lib/` is a TypeScript port of kage's parser and rules. `test/parity.test.ts` holds it to results recorded from the kagectl binary (`scripts/gen-parity.sh`).
- The city loads only on screens 768 px and wider, after the page is usable, and renders only while something moves.
- Kage is the canonical SVG sprite laid over the canvas, never redrawn in 3D.

## Security and privacy
Report vulnerabilities as described in [`SECURITY.md`](SECURITY.md).

- No server side, no analytics, no third-party resources. The page's Content Security Policy sets `connect-src 'none'`, so the page cannot make a network request at all.
- Share links put the file in the URL fragment (`#c=…`), which browsers never send to a server. Anyone with the link can read the file: share it like you would share the file.
- Parse errors never quote the file. Pasted text reaches the page only as text, never as markup.

## Limits
- The phone section simulates kage's Telegram alerts; the guard is built, but kage is not published yet, and the section says so.
- Long-syntax ports (`target:` / `published:`) are reported, but the fix only rewrites short-syntax ones; the others are listed for a manual change.
- The site is not deployed anywhere.

## kagebit projects
- [kage](https://github.com/kagebit/kage): command line guard for Docker hosts (private for now).
- [pulse](https://github.com/kagebit/pulse): is it down for everyone, or just me? (private for now).
- [portfolio](https://github.com/kagebit/portfolio): the kagebit site (private for now).
- [selfhosted-n8n-ai-stack](https://github.com/kagebit/selfhosted-n8n-ai-stack): local AI stack in one compose file (public).

## License
MIT. See [`LICENSE`](LICENSE) and [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). The names and the mascot are not covered by the license ([`TRADEMARKS.md`](TRADEMARKS.md)). Attribution: [`NOTICE`](NOTICE).
