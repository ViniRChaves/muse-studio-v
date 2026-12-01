# COMMUNITY LAUNCH — Final report (FINAL GATE, secs.1-8)

Muse Studio V 6.2.0 — 2026-12-01. Feature freeze in force: this mission
fixed, verified and prepared the launch; it added no features.

## GitHub — final state

- `main` and `public-ready` are synchronised at the same commit; the
  integration was a fast-forward (no force push). Before this mission,
  `main` still showed the pre-6.2 README with the retired claims
  ("Develop without limits", "No paid APIs", "Everything is local") —
  exactly the inconsistency an external review found. The public README
  (EN + PT-BR) now carries the official slogan **Build beyond the
  editor.**, the 6.2.0 download table with the macOS Intel row marked
  pending, and the real suite size (48 test files — the READMEs briefly
  said 47 after the contract tests landed; corrected).
- Repository description and homepage already matched the official short
  description; verified. Unauthenticated access to the repo, README,
  docs and release was verified from a signed-out fetch.
- Tag `v6.2.0` points at the release commit whose required CI is green
  on Windows, macOS and Ubuntu.

## CI

Required CI (windows-2022, macos-latest, ubuntu-latest; npm ci + full
suite; no continue-on-error) is green on the tagged commit. The runs for
the final README commit were queued at report time (GitHub runner
congestion affected every queue that day, including macOS).

**macOS intermittent failures — investigated, not assumed.** Two macOS
suite failures were observed during PUBLIC READY (one in required CI,
one as the release workflow's suite gate); neither reproduced — the same
commits passed the full macOS suite before and after, and the release
gate passed on re-run. To identify the failing test instead of blaming
the runner, a per-file diagnostic workflow was run on macos-latest
(branch `ci-diag2`); at report time it was still in GitHub's macOS queue,
so the failing test is **not yet identified** and this item stays open
honestly. Timer-sensitive tests exist (bridge timeouts, an fs-watch test
with a 20 ms wait) and are the prime suspects under runner load.

## Release and platforms

v6.2.0 published with 11 assets (7 packages + 3 SHA256SUMS + SBOM).
Windows x64: **Supported**, validated end to end (installed from the
public release; checksum verified). macOS Apple Silicon: packages
published, **Experimental**. macOS Intel: build still in the GitHub
macos-13 queue at report time; the workflow attaches it to the release
automatically — the launch does not block on it, and every public text
(README, website, release notes — the notes were corrected in this
mission) now says so instead of promising it. Linux x86_64: published,
**Experimental**. Linux ARM64: not built (declared). Nothing is
code-signed or notarized; that is stated everywhere, and no material
recommends disabling OS protections.

## Website — final validation

- Independent QA pass (desktop 1919x998): showcase, trailer, FAQ,
  downloads and PT page functional; it found three real defects, all
  fixed in this mission (below). It could not resize its viewport, so
  the responsive gate was closed separately:
- **Viewport matrix run for real** (headless Chromium with device
  emulation, on the author's PC): 360x800, 390x844, 430x932, 768x1024,
  1440x900, 2560x1080 — **no horizontal overflow at any size**
  (scrollWidth == innerWidth everywhere), 9 showcase tabs and all
  download links present at every size, PT page checked at 390x844,
  and **zero console errors/exceptions** captured across all loads.
- Fixes shipped: the AI Workspace tab showed a Settings/Guardian
  capture (a mislabeled asset) — replaced with a real Agent-layout
  capture taken from the installed 6.2.0; macOS platform cards
  (EN + PT) no longer claim Intel builds exist; PT page completed
  (platform heading, download-center label, case-study links, edition
  label — the slogan itself stays in English as the brand line);
  download links restyled as proper touch targets; PLATFORM_SUPPORT
  link now points at `main`.
- A short website tour video was recorded from the live site (smooth
  scroll, showcase tab switches, FAQ) and is in the press kit
  (`website-tour.mp4`, ~52 s). Known minor issue, declared: the product
  trailer opens with ~7 s of static logo card (the author's official
  trailer, left as authored).

## Compliance (Gadget SDK)

Terms re-read live on 2026-12-01; `docs/GADGET_SDK_COMPLIANCE.md` gained
a re-verification addendum: no Token embedded or distributed (each user
pairs their own account), no account sharing, no circumvention,
independent and non-commercial, no suggestion of Meta endorsement. The
residual question — the SDK is "not a developer platform" — is not
hidden: the official community post explicitly asks the Gadget SDK team
for guidance on the integration and its appropriate use.

## Launch channels (sec.7 table — approval required before new channels)

| Channel | Rules that decide it | Text | Video | Eligibility | Status |
|---|---|---|---|---|---|
| Discord — Muse Gadgets (#projects) | Channel rules to be confirmed live at posting; project-sharing is the channel's purpose | Author's official community text (verbatim) | community-clip.mp4 | Eligible — authorised in SHOWCASE, reaffirmed in this brief | **Pending**: author's Chrome unavailable at execution time; Discord sign-in not yet confirmed |
| LinkedIn | Own profile, self-promotion allowed | Author's official PT text | Trailer | Done previously | **Published 2026-12-01** — https://www.linkedin.com/feed/update/urn:li:ugcPost:7533484691429990400/ (do not duplicate) |
| Hacker News — Show HN | **No AI-generated text (not even edits); no automated posting; author must discuss; no vote solicitation** | Author's HN text as a base — **he must rewrite in his own words and post manually** | None (text forum) | Project eligible; agent publication prohibited by the rules | Awaiting the author |
| Reddit — r/opensource | Promotional flair required; OSI licence (MIT OK); self-promo <10% of activity; **AI-generated content is ban-worthy**; no drive-by posts | Author-written | None | Conditional on his genuine participation | Awaiting the author |
| Reddit — r/electronjs | Promotion only with prior moderator permission | Modmail first | None | Conditional (permission) | Not started |
| DEV Community | #showdev for launches; AI assistance must be disclosed; AI-assisted articles must not promote the author's own product → the post must be his own writing, with disclosure (the build story itself is the disclosure) | Technical article by the author | Trailer embed | Eligible with disclosure + his authorship | Awaiting the author |
| Product Hunt | Personal account at least 1 week old; no upvote requests; no bots or mass messaging | Tagline (<=60 chars) + description from the main text | Trailer + screenshots | Eligible if his account meets the age rule (to verify) | Awaiting approval/verification |
| X (@The0mori) | — | SHOWCASE EN text (prepared, unpublished) | Short video | **Conflict**: he cancelled X on 2026-12-01; this brief lists X among previously authorised channels | Awaiting his decision |
| Brazilian dev communities | Vary by community; check before posting | Main text, PT version by the author | Trailer PT | To be selected by technical relevance | Not started |

No prior publications of this project were found on HN, Reddit, DEV or
Product Hunt (web search, 2026-12-01); LinkedIn is the only prior post.
Other projects share similar names (e.g. "Muse Studio" for VS Code) —
ours is always presented as **Muse Studio V** by ViniRChaves.

## Readiness

**CONDITIONAL.** The product side is READY: GitHub synchronised and
accurate, release public with honest platform wording, website verified
across the full viewport matrix with zero console errors, compliance
posture documented with its open question stated. The launch itself
cannot be executed unilaterally: the community post waits on the
author's browser/sign-in, HN/Reddit/DEV require his own hand by their
rules, X needs his decision after his earlier cancellation, and two
evidence items sit in GitHub's queues (macOS Intel build; the per-file
macOS diagnostic). No engagement or results are claimed anywhere in
this report because none exist yet.
