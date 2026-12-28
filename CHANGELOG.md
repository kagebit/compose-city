# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [SemVer](https://semver.org/).

## [Unreleased]

## [Unreleased]

### Changed
- Grade: medium and low findings cost points once per rule, not once per service, as in kagectl.

## [1.4.0] - 2026-12-28
### Added
- The home page is one screen: file, city and report side by side; how it works, the mobile app (marked as in development) and questions open as side sheets. The scroll story moved to `/story/`.
- Security headers for the static host (`public/_headers`) and a 404 page in EN and ES.
### Fixed
- A port whose host number comes from a variable (`"${DB_PORT}:5432"`) now counts in the findings and the grade,
  as in `kagectl` 0.6.1. It was only listed as unreadable.
- README: the note about the phone section matched an older label.
### Changed
- `minimatch` updated in the lockfile (`npm audit`).

## [1.3.3] - 2026-11-21
### Fixed
- The hero pill said "Pre-release v0.1" and the install notes "the public v0.1" while kage is at v0.5.0. The copy no
  longer names a kage version ("Pre-release" / «Pre-lanzamiento», "the first public release"; the phone mock
  said "Coming in v0.2" for a guard that exists: now "Built, not published yet"); a test keeps
  version numbers out of the site copy.
### Changed
- README in EN and ES: hero image, kagebit project links, security, v1.3.2 status.

## [1.3.2] - 2026-11-21
### Changed
- The CLI command is now `kagectl`; Compose City is unchanged otherwise. The hero command, the terminal prompt, the how-it-works steps and the FAQ name `kagectl`; the brand stays Kage. Rules, hero terminal fixture and parity corpus re-run from kage's rename branch with the `kagectl` binary: no change.

## [1.3.1] - 2026-11-20
### Fixed
- R6 no longer reports switch values as plain-text secrets (`MARIADB_RANDOM_ROOT_PASSWORD: "1"` is a setting). The list (`0`, `1`, `true`, `false`, `yes`, `no`, `on`, `off`; trimmed, case-insensitive) is R6 `ignore_values` in kage's `rules.yaml` and arrives through `npm run sync`, so a sync can no longer undo it. The parser still keeps only a boolean, never the value. Parity corpus re-recorded from the kage binary.

## [1.3.0] - 2026-11-16
### Repository
- History rewritten without push (approved by kagebit): the Chrome profiles Lighthouse had left in old commits (2968 paths starting with `C:\Users\…`) are gone from every commit; tags v1.0.0–v1.2.1 recreated on the clean commits. Every tree is identical to before except those paths. Backup bundle in `~/src/_backups/`.
- The local Modern Web Guidance skill lives in `.claude/skills/` at project level and is not versioned.

## Modern Web Guidance audit (merged in 1.3.0)
### Changed (audit against Google Chrome's Modern Web Guidance; see docs/modern-web-guidance-audit.md)
- Landmarks: `<main>` now lives in the landing and ends before the footer, so the footer is the page's `contentinfo` (it used to sit inside `<main>`). Five sections no longer carry `aria-labelledby`, which turned them into landmark regions; their headings still navigate. The FAQ keeps its label.
- Hero copy button: the announcement moved out of the button into its own `role="status"` element, emptied after 1.6 s, with a no-break space on repeats so VoiceOver does not swallow them.
- Keyboard: the hero command (it scrolls at 320 px with its scrollbar hidden) and the fix diff are focusable; the diff is a named region.
- The phone still of the city is a lazy `<img>` instead of a CSS background: it is not fetched on phones until the demo is near, and never on desktop.
- FAQ items slide open and closed (`::details-content`, `interpolate-size`), only without reduced motion; browsers without `interpolate-size` open instantly.

## [1.2.1] - 2026-11-16
### Fixed (code review of 1.2.0)
- Terminal: leaving and coming back during the pause before the repeat no longer loses the repeat or leaves Pause visible; the latest visibility entry is used; a hidden Pause hands focus to Replay; the button label carries the state (no aria-pressed on top).
- The screen reader summary takes the grade from kage output too, not from a hand-written sentence.
- The fixture parser reads each finding up to the blank line and fails if it is not three lines; the order test really checks the order; a test guards the nine scroll timelines the board uses.
- gen-terminal.sh stops on a kage error and replaces the hostname literally.
- An old hero rule no longer overrides the desktop padding; copy feedback is announced and does not flicker.

## [1.2.0] - 2026-11-16
### Changed
- New landing, direction "night watch" approved by kagebit: ink and amber, Bricolage Grotesque and JetBrains Mono, Kage standing guard over a terminal.
- Hero: one sentence, the `kage scan -f docker-compose.yml` command with a copy button and the line "Install: coming with the public v0.1", "Try the demo", and kage's real output for the homelab example. The output is recorded from the kage binary by `scripts/gen-terminal.sh` (EN and ES) and checked against the web scan by a test.
- The terminal replays how the result came in with the Web Animations API: plays when on screen, once plus one repeat, with Pause and Replay; a static summary for screen readers; the final state under reduced motion or without JavaScript.
- New sections: the problem (UFW status, the compose line, kage's own words) and "From F to A", where kage's real grade after each fix follows the scroll through CSS scroll-driven animations behind `@supports` and `prefers-reduced-motion: no-preference`.
- The 3D city stays as the demo, on the night palette. Telegram section kept as "Coming in v0.2". FAQ and footer with licences.
### Removed
- The six-act scroll story of 1.1.0, which took over the scroll, and its still frames.
### Security
- Lighthouse reports are committed without base64 screenshots; `.gitleaks.toml` allowlists the older ones, which matched a token pattern by chance.

## [1.1.0] - 2026-11-16 (PROVISIONAL: rejected by kagebit on 2026-11-16 and replaced by 1.2.0)
### Added
- A scroll story replaces the static hero: one 3D city pinned on screen, six acts driven only by the scroll. The city builds itself with scaffolding one step ahead; the camera leans in on `db`; night falls with the scroll and the open doors light up one by one (the peak); `kage scan` diagnoses it; each door closes and the real grade climbs, rule by rule, back to day; then "now check yours".
- Phones get the same six acts as still frames rendered from the same city (`public/story/`, `scripts/story-shots.mjs --stills`).
- Scroll-story tests (Vitest timeline, Playwright desktop, reduced motion and phone).
### Changed
- The interactive city moved into the "Now paste yours" section. The separate problem section is now told by the story.

## [1.0.0] - 2026-11-16
### Added
- In-browser check of a docker-compose file with kage's rules R1 to R10, the same score and the same grade A to F. Rules synced from kage's `rules.yaml` with schema validation (`npm run sync`).
- Parity with the kage CLI: the three reference examples plus a corpus of edge cases recorded from the kage binary.
- The city: an isometric Three.js scene, one building per service and one door per published port, with Intruder Mode. Phones get a still image instead of WebGL.
- The fix: exposed ports rewritten to `127.0.0.1` in place, with a diff and a copy button.
- Share links that keep the file in the URL fragment, and a 1200×630 PNG card.
- Landing in English and Spanish: hero, problem, phone simulation of kage v0.2 (labelled as coming), install (coming soon), FAQ.
- Content Security Policy with `connect-src 'none'` and a Playwright test that pasted text never appears in a request.
### Fixed before release (code review)
- YAML merge keys (`<<: *common`) and multi-document files are read like kage reads them; a file kage graded C was graded A.
- Up to 1000 alias uses; the size limit counts bytes; huge or crafted share links are refused.
- A file with a plain-text secret is not put in a share link.
- Numeric short ports (`- 6379`) are fixed in place; doors are keyed on address and protocol.
- Large files stay responsive: the city draws at most 60 buildings and the layout is linear.
- The error is announced politely, only when it changes, and the editor is marked invalid.
