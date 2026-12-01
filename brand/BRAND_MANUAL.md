# Muse Studio V — Brand Manual (v2, GLOBAL SHOWCASE)

**Product:** Muse Studio V · **Compact:** Studio V
**Slogan:** Build beyond the editor.
**Positioning:** An independent workspace for the agentic era.
**Status line (use where a descriptor is needed):** Independent · Experimental · Open Source

This manual governs all public presentation of Muse Studio V from the GLOBAL SHOWCASE launch onward. It supersedes `branding/BRAND.md` (v1) for public materials. The V symbol and the core palette are unchanged from v1.

## The V symbol

- Built on a 64×64 grid: body `M5 6 H17 L32 43 L47 6 H59 L38 56 H26 Z`; the Studio Blue wedge `M47 6 H59 L43 43 L38 29 Z` sits inside the right arm — it is the distinctive detail of the mark.
- Proportions: width 54/64, height 50/64, arm thickness 12 units, truncated vertex (flat 12-unit base) for optical stability at small sizes.
- Clear space: at least one arm thickness (12 units) on all sides.
- Minimum size: 16 px digital. Below that, use a monochrome version.
- Never rotate, stretch, recolor the wedge, add gradients or shadows, redraw the V in a typeface, or place it on low-contrast backgrounds.

## Files (brand/)

- `logo/` — symbol-v (dark backgrounds), symbol-v-graphite (light backgrounds), mono light/dark/blue, app-icon, horizontal and vertical lockups (SVG).
- `png/` — app icon and symbol at 16, 24, 32, 48, 64, 128, 256, 512 px.
- `icons/` — studio-v.ico (app), symbol-v.ico, favicon.svg, favicon-16/32.png.
- `social/` — avatar.png (app icon 512), github-banner, og-image, linkedin-banner (SVG sources + rendered PNG).
- `video/` — trailer thumbnails and title-card assets.
- `palette.json` / `palette.css` — the official color tokens.

## Palette

| Color | Hex | Role |
|---|---|---|
| Graphite | #181818 | Primary dark background |
| Carbon | #252526 | Raised surface on dark |
| Studio Blue | #6899ED | Accent: actions, selection, focus, active states; the V wedge |
| Platinum | #F0F0F2 | Primary light foreground; symbol body on dark |

Blue is reserved for important actions and states — never a decorative fill. Full interface surfaces and text tokens for the app's five themes live in `src/renderer/tokens.css`.

## Typography

- Interface and headings: Segoe UI (system), Inter as alternative.
- Code: Cascadia Code, Consolas.
- Wordmark in lockups: Segoe UI Semibold; the "V" in Bold. Status lines in uppercase with 1.6–2.5 tracking.

## Usage

- Correct: the symbol on its own; the official lockups; monochrome when the background requires it; the status line as the only descriptor.
- Incorrect: implying Meta affiliation or endorsement; pairing the mark with claims of official status; altering the symbol; using the mark to promote token distribution or access schemes.

## Voice and compliance (binding for all public materials)

- Muse Studio V is an **independent, experimental** open-source project, built in collaboration with Muse AI. It is **not affiliated with or endorsed by Meta**.
- The MIT license covers the application's code. It does **not** grant rights to Muse services.
- The app integrates experimentally with the Muse Gadget SDK. Each user installs the official SDK and pairs **their own** Muse account. No tokens are distributed.
- Model inference happens in the user's own Muse service — never describe the app as offline inference.
- Forbidden claims: unlimited AI, unrestricted free access, API bypass, an alternative to paying for Muse, officially approved technology, "100% safe".

## Note on the slogan

Versions up to 6.1.0 shipped with the in-app line "Develop without limits." The public launch slogan from GLOBAL SHOWCASE is **"Build beyond the editor."** Public materials use the launch slogan; the shipped application is unchanged.
