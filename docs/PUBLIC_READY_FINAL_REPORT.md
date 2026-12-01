# PUBLIC READY — Final report (secs.33/35)

Muse Studio V **6.2.0 · Cross-Platform Edition** — 2026-12-01.
Repository: https://github.com/ViniRChaves/muse-studio-v
Website: https://vinirchaves.github.io/muse-studio-v/
Release: https://github.com/ViniRChaves/muse-studio-v/releases/tag/v6.2.0

## Outcome

Any developer can now discover, download, install, configure and try Muse
Studio V without the author: the mandatory CI is green on Windows, macOS and
Ubuntu; real self-contained packages are published with SHA-256 checksums
and an SBOM; a Setup Wizard, Explore Mode, Agent Review Center, Connection
Doctor and Update Center ship in the product; the website was fully
redesigned and audited in two cycles; and 6.2.0 is installed and verified on
the author's own Windows PC with his data intact.

## Release 6.2.0 assets (published 2026-12-01)

| File | Size |
|---|---|
| Muse-Studio-V-Windows-Setup.exe | 130,813,464 B |
| Muse-Studio-V-Windows-Portable.zip | 165,083,287 B |
| Muse-Studio-V-macOS-arm64.dmg | 132,250,371 B |
| Muse-Studio-V-macOS-arm64.zip | 128,457,388 B |
| Muse-Studio-V-Linux-x86_64.AppImage | 137,570,008 B |
| Muse-Studio-V-Linux-amd64.deb | 111,280,692 B |
| Muse-Studio-V-Linux-x86_64.tar.gz | 131,174,764 B |
| SHA256SUMS-{windows,linux,macos-arm64}.txt | with the release |
| SBOM.spdx.json (app runtime deps, from the lockfile) | 10,018 B |

Windows Setup SHA-256 `277b3cec5a5d9a44d226bd87b300acd2c7f6b91d27480bb577f762bb81213510`
— verified byte-for-byte against the published checksums before installing.
macOS Intel (x64) packages were still in the GitHub CI queue at publication;
the release workflow attaches them to the same release when the job
finishes. All builds are unsigned (declared everywhere it matters).

## Verification evidence

- **CI**: the tagged commit's required CI is green on windows-2022,
  macos-latest and ubuntu-latest (48 test files). The root cause of the old
  Windows failure (node-gyp vs Visual Studio 18 on the newest runner image)
  was diagnosed and fixed by pinning windows-2022, and a real product bug
  found along the way — the SKILL.md parser breaking on CRLF files — was
  fixed with regression tests.
- **Suite**: 48 test files, all green, including new contract tests that
  pin the release artifact names, the required-CI matrix and the packaging
  configuration.
- **Install (author's PC)**: NSIS Setup installed per-user next to the
  previous 6.1.0 (which remains untouched as the rollback path). The
  installed app reports version 6.2.0 / Electron 45.5.0; his project,
  checkpoint, settings (theme, language) and Muse bridge (alive, protocol
  v3) carried over; the Connection Doctor reports "Tudo operacional"; the
  Setup Wizard still awaits his own first run (it was photographed, not
  completed). Real screenshots: Setup Wizard, home, Connection Doctor,
  Agent Review Center (in the press kit; the Review Center capture is also
  live in the website showcase).
- **Security**: gitleaks over history and working tree — no real credential
  (3 findings are planted fake test fixtures); website clean; see
  `docs/PUBLIC_READY_SECURITY_AUDIT.md`.
- **Website**: two independent audit cycles; cycle-2 fixes (hero entrance,
  compact tabs, full PT-BR sweep) verified live; Download Center now links
  the real 6.2.0 assets with sizes. Mobile viewport not verified (the audit
  browser could not resize) — declared, not hidden.

## Honest classification

- Windows 10/11 x64: **Supported** (validated end to end, installed).
- macOS (Apple Silicon): **Experimental** — CI builds + suite green; never
  run on a real Mac. Intel: build pending in CI queue.
- Linux x86_64: **Experimental** — suite green, native modules
  load-verified; GUI not run in the build environment.
- Muse integration: validated end to end on Windows only; experimental
  by nature (official Gadget SDK, not a developer platform — see
  `docs/GADGET_SDK_COMPLIANCE.md`).
- One macOS suite-gate failure occurred during the release build and did
  not reproduce (same commit green in required CI before and after); it was
  handled by re-running the failed job, never by editing tests.

## Not done / pending

- macOS Intel assets: waiting on GitHub's macos-13 queue (automatic when it
  runs).
- Website demo video as a separate file: not produced; the site carries
  the product trailer and the interactive showcase; a full-page capture
  from audit cycle 1 is kept with the audit records.
- Community/social launch: **not part of this mission** (by the brief) —
  readiness is declared below for the separate launch mission.
