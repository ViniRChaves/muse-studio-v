# PUBLIC READY — Website redesign report (secs.16-23)

Date: 2026-12-01. Site: https://vinirchaves.github.io/muse-studio-v/ (EN + PT-BR),
branch `gh-pages`. The redesign replaced the SHOWCASE-era pages with a new
visual system while preserving every existing URL, the case-study pages, the
sitemap and all published claims discipline (no invented metrics, no
world-first claims, limitations stated next to features).

## What changed

- **Design system**: brand palette from the product (graphite/carbon ground,
  platinum text, Muse blue accent), one motion language (600 ms
  cubic-bezier reveals, hero entrance, cursor spotlight on fine pointers),
  all motion disabled under `prefers-reduced-motion`, zero tracking and zero
  external requests (single local stylesheet + single local script).
- **Hero**: the official slogan "Build beyond the editor.", the brief's
  subtitle verbatim, three CTAs (Download / demo / GitHub), the real editor
  capture in a window frame with two floating real captures.
- **Sections**: the story (no generic copy), the trailer, an **interactive
  product showcase** (9 systems, tabs swap image/caption/description and
  show per-feature limitation notes), the architecture flow with
  local/official/external zones labelled, review & recovery, creative tools,
  **"Your workspace. Your platform."** (per-OS support level, formats,
  integration status, signing honesty), a **Download Center** with
  client-side OS detection (local only), an honest status table, FAQ,
  author and footer.
- **PT-BR page**: full translation in Brazilian Portuguese (see cycle 2).

## Audit cycles (sec.23)

- **Cycle 1** (independent visual audit in a clean browser, desktop
  1919x998, EN+PT, full-page PDF captured): no broken sections, 0 broken
  images, tabs/FAQ/video verified working; platform section praised for
  candour. Findings: hero nearly invisible at first paint (slow staggered
  fade), PT page in European Portuguese, roomy showcase tabs, dark/small
  text inside real captures (inherent to real dark-theme captures; kept
  honest rather than retouched).
- **Cycle 2** (fixes + re-verification): hero entrance shortened and
  de-staggered (content substantially visible at first paint, fully visible
  in <1 s), tabs compacted, and a full PT-BR sweep of the page AND the
  dynamic strings (Detectamos/Detecção sem rastreamento, registrada/
  atomica, registro, suíte, mockups, "roda nativamente"). A stale-script
  cache initially masked the JS fixes; a `?v=3` cache-bust on CSS/JS plus a
  live fetch confirmed the corrected strings are what the site now serves.
- **Not verified**: mobile viewport (390 px) — the audit browser could not
  resize; the CSS has explicit small-screen rules (floating captures hidden
  <=860 px, stacked layouts) but no real-device mobile pass was performed.
  A full-page capture (PDF) from cycle 1 is kept with the press kit.
