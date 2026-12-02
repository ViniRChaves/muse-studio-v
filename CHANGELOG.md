# Changelog

All notable changes to Muse Studio V are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/) and versions follow [Semantic Versioning](https://semver.org/).

## [6.2.2] — Patch — 2026-12-01

### Fixed
- **OBS-001 (intermittent macOS CI failure) resolved**: a measurement race in the bridge crash-recovery test (`src/tests/f3.js`) — the watcher writes the `working` status before spawning the detached child process, and the test photographed the delivery counter before the child's first (and only) delivery was recorded; under load the no-resend comparison read 1 !== 0 with zero resends. Identified with community help (issue #3, log analysis by @001005HS), reproduced locally under CPU load (4 failures in 15 runs, identical signature), and fixed by sequencing the test to wait for the first recorded delivery; the assertion itself is unchanged. Post-fix: 15/15 runs under the same load, full suite green, CI green on all three platforms in two consecutive attempts.

### Notes
- No product code changed in this release; it exists so the published packages bundle the corrected test suite and the public record matches the repository. Platform status is unchanged from 6.2.1 (the macOS Intel build remains queued in GitHub CI and attaches automatically when built).

## [6.2.1] — POLISH & RELIABILITY — 2026-12-01

### Fixed
- **CRITICAL (distribution): the 6.2.0 public packages shipped without the Monaco editor and xterm frontend** (`renderer/vendor/` was excluded from git by an overly broad ignore rule, so CI packaged a checkout without them). Vendor files are now GENERATED at install/build time from lockfile-pinned dependencies (monaco-editor 0.58.0, @xterm/xterm 6.0.0, @xterm/addon-fit 0.11.0), and a permanent **Release Integrity Gate** (structural content verification on every platform + a functional test that runs the packaged app: Monaco renders, edits and saves; xterm executes; clean shutdown) blocks any incomplete release.
- **Vendor generation on Windows (BUG-016)**: the postinstall generator computed its root with a forward-slash pattern that never matches Windows backslash paths, crashing `npm ci` on Windows; found by CI, reproduced and fixed with a platform-correct path computation, verified on Windows Node (148 files, identical to Linux).
- **Bridge reply recovery (BUG-001)**: when the reply stream fails mid-task (observed at ~304 s), the watcher now recovers the late reply through the official subscription interface — without ever resending the task — or ends the task in an honest "uncertain" state with clear guidance, instead of showing a raw technical error.
- **Shutdown hang (BUG-011)**: closing the app with a PTY terminal open no longer hangs the main process or leaves orphaned shells; teardown runs at before-quit and terminates only the instance's own process trees.
- **PTY mount failure (BUG-009)**: a terminal whose frontend fails to load no longer leaves an orphaned backend session and a dead tab.
- **Emergency editor (BUG-005)**: the fallback editor now activates on EVERY Monaco failure path, preserves content both ways, and offers a working retry with a persistent, understandable message.
- **Monaco model collisions (BUG-012)**: models are keyed by absolute project path and reused safely; reopening projects with restored tabs no longer throws "model already exists", and same-named files in different projects cannot bind the wrong model.
- **Chat drafts (BUG-008)**: a sent message can no longer resurrect as a draft; the composer is cleared only after durable registration, typing during a send is preserved, and double-send is guarded.
- **Markdown (BUG-006)**: tables (with alignment and horizontal scroll) and ordered lists render correctly; the renderer passed an XSS battery (script/HTML escaping, dangerous link protocols).
- **Restore dialogs (BUG-002)** now state plainly that files created after a checkpoint are removed by a full restore, and that the automatic safety checkpoint makes it undoable. **Project name sanitisation (BUG-003)** is now reported to the user instead of happening silently.
- **Small windows (BUG-010)**: responsive layout — panes clamp to the viewport with a guaranteed 300 px center, and under 950 px the left pane becomes an overlay drawer; verified at 800x600 and at 150%/200% DPI-equivalent widths.
- **Leaks (BUG-013/014)**: Monaco models are disposed on tab close, project switch and go-home; the split view uses its own model; the sprite-sheet animation timer stops when leaving the asset view.

### Tests
- Suite grew from 48 to 54 files (qa1-qa6: packaging, shutdown, bridge fault injection, drafts, Markdown/XSS, layout, model lifecycle, release gate), all green. A 20-cycle open/close battery on Windows completed with 0 errors, 0 residual processes and no memory growth. Full evidence: `docs/qa/` (BUG_REGISTER, BRIDGE_RELIABILITY_REPORT, PROCESS_LIFECYCLE_REPORT, MEMORY_AND_PERFORMANCE_REPORT, RELEASE_INTEGRITY_REPORT, FINAL_REPORT).

## [6.2.0] — PUBLIC READY · Cross-Platform Edition — 2026-12-01

### Added
- **Cross-platform distributions**: self-contained packages built by CI — Windows installer (NSIS) + Portable ZIP, macOS DMG + ZIP (Apple Silicon and Intel), Linux AppImage + DEB + tar.gz. Honest support levels in `docs/PLATFORM_SUPPORT.md` (Windows supported; macOS and Linux experimental). Builds are unsigned.
- **Platform Adapter** (`src/core/platform.js`): per-OS paths, data folders, shells and bridge detection; the author's machine path is now only a legacy fallback.
- **Setup Wizard**: six first-run steps (platform, Muse connection or Explore Mode, first project, quick preferences) in PT/EN/ES.
- **Explore Mode**: the full local workspace with no Muse account, clearly badged in the UI.
- **Agent Review Center**: per-file checkpoint diffs, integrity verification and per-file restore.
- **Connection Doctor**: platform, data folder, disk, bridge and watcher checks with a concrete fix per failure.
- **Update Center**: checks the latest GitHub release and links the right package per platform; nothing installs without your action.
- **Agent Provider Interface**: modular provider registry; the Muse Gadget Adapter is the only implementation.
- Website redesigned (hero composition, motion system, interactive product showcase, cross-platform section, Download Center) in EN and PT.

### Fixed
- **CI is green on Windows, macOS and Ubuntu**: the Windows `npm ci` failure (node-gyp vs Visual Studio 18) is fixed by pinning the matrix to windows-2022, and Actions were updated to v5.
- **CRLF bug**: skill files saved with Windows line endings lost their metadata; the parser now normalizes line endings, with regression tests.

### Tests
- Suite grew from 44 to 48 files (platform adapter, doctor/updates/checkpoints, provider registry, release contract), all green on the three OSes in CI.

## [6.1.0] — FOUNDATION — 2026-12-01

### Changed
- **Electron 33.2.1 → 45.5.0** (Chromium 156, Node 24): the 33 line was end-of-life; 45 is a security-supported line. `better-sqlite3` 13.2.0 (N-API) and `@lydell/node-pty` 1.1.0 power the native parts. `npm audit`: 0 vulnerabilities.
- Startup measured with the app's own instrument: 862 ms (baseline) → 401–532 ms across measured launches on the same machine.

### Added
- **Guardian 2.0** — permission profiles (Read Only, Workspace, Developer, Administrative, Custom) enforced at the single IPC choke point, with an append-only local audit log (metadata only, rotation at 1 MB) for sensitive operations and denials.
- **Time Machine 2.0** — checkpoints rewritten: per-file SHA-256 manifests, a content-addressed blob store with deduplication, integrity verification, staged restore with a mandatory safety checkpoint, selective per-file restore, diff by hash, retention + garbage collection, and a restore journal. Credential files are excluded by policy.
- **Bridge 3.0** — persistent deduplication by full task identity, atomic status writes, a watchdog with honest timeout states, cancellation that distinguishes "before send" from "after send", a bounded queue, and per-task attempt tracking.
- **Real PTY terminal** — ConPTY on Windows via `@lydell/node-pty`, xterm.js tabs alongside the line terminal; open is Guardian-gated (`exec`).
- **Export Center privacy** — content-based secret detection (masked findings only) on export previews; exports with possible secrets require explicit confirmation in the UI and are blocked at the IPC layer without it.
- **Interface language option** — Português (BR) / English / Español in Settings, applied through a translation layer that never touches persisted identifiers.
- **First-run card** on the Home screen: live bridge status, first project, and where data lives; dismissible and persisted.
- **Quality Lab E2E** — the 20 main flows exercised for real over CDP against the running app, including a real Muse task with a verified file change (`docs/FOUNDATION_QUALITY_LAB.md`, harness in `src/tests/ql/`).

### Fixed
- WCAG contrast: accent-as-text now measures ≥ 4.5:1 in every theme × accent combination (previously as low as 2.92:1); text remains ≥ 7:1. Guarded by an automated measurement test.
- Settings checkbox rows no longer push their labels away from the checkbox.
- Build: the distribution no longer ships better-sqlite3's C sources (`deps/`, ~10 MB).
- Privacy: personal identifiers that had reached the public tree in test fixtures and old docs were scrubbed and republished; gitleaks config, a pre-commit hook and a CI secret-scan were added (full record in `docs/PRIVACY_AUDIT_2026-12-01.md`).

### Security
- Secret scanning (gitleaks) over the full history and tree: no real credential was ever published; prevention is now layered (`.gitignore`, `.gitleaks.toml`, pre-commit hook, GitHub Secret Scanning + Push Protection, CI workflow).

## [6.0.0] — Muse Studio V — 2026-12-01

- New name and identity: **Muse Studio V** ("Develop without limits."), original V symbol, "Studio V" design system with semantic tokens and 5 themes (Dark, Light, Midnight, OLED, Custom).
- VS Code-style workbench: activity bar, 9 menus, real status bar, Home with project lists, a real Problems tab, Git decorations in the tree, full pt-BR interface.
- F11 native fullscreen; VS Code-style editor actions on both Monaco editors.
- 403 automated tests; installed over 5.0.1 with data and settings preserved.

## [5.0.1] — 2026-12-01
- Fix: Paint's "version.png" misdetection in tool detection (GUI tools are presence-only, never executed for detection).

## [5.0.0] — ASCENSION — 2026-12-01
- Templates, workspaces, verified ZIP engine, Export Center, Build & Release Center, long tasks, extensions. 314 tests.

## [4.1.0] — INTELLIGENCE — 2026-12-01
- Context Engine (FTS5), agent teams, memory, diagnostics center. 224 tests.

## [4.0.0] — NEXUS — 2026-11-30
- First consolidated generation of the Studio line: workbench, bridge to Muse via the Gadget SDK, Guardian, Time Machine, skills. 131 tests.
