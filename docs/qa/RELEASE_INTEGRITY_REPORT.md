# RELEASE INTEGRITY REPORT — Muse Studio V 6.2.1 (POLISH & RELIABILITY)

## The 6.2.0 failure this gate exists to prevent

The public 6.2.0 distribution shipped WITHOUT renderer/vendor/:
the .gitignore rule added in the FOUNDATION privacy audit kept
the Monaco/xterm vendor tree out of git, so CI faithfully
packaged a checkout with no editor and no terminal frontend.
The unit suite was green because it never inspects the packaged
content. Root cause and sweep: BUG_REGISTER BUG-004.

## The fix (pipeline, not hand-copying)

Vendor is GENERATED at install time from lockfile-pinned
dependencies (monaco-editor 0.58.0, @xterm/xterm 6.0.0,
@xterm/addon-fit 0.11.0) by src/tools/gen-vendor.js (postinstall),
which fails the install if any required file is missing.
renderer/vendor/ is a build artifact again — correctly ignored.

## The gate (permanent, two layers)

1. Structural — src/tools/verify-package.js <resources/app>:
   required core files; the exact vendor files the app loads
   (loader.js, editor.main.js/css, xterm js/css, addon-fit);
   Monaco >= 100 files incl. the editor worker; LICENSE files;
   core >= 40 modules incl. the critical five; skills >= 16;
   native binaries (.node) for better-sqlite3 and the @lydell
   node-pty platform packages; and EVERY local src/href
   reference in index.html must resolve to a packaged file.
   Exit 1 with an itemised MISSING list blocks the build job.
2. Functional (Windows) — src/tools/functional-gate.js:
   launches the PACKAGED executable with an isolated profile and
   drives the real flow over CDP: fixture project -> create file
   -> Monaco actually renders (not the emergency editor) -> type
   -> save -> byte-exact content on disk -> close/reopen ->
   content persists -> xterm mounts -> command output appears in
   the terminal buffer -> appQuit -> main process exits -> ZERO
   residual processes of the instance.

Wiring: .github/workflows/release.yml runs the structural gate
in all four build jobs (Windows, Linux, macOS arm64, macOS x64)
and the functional gate in the Windows job, BEFORE checksums and
upload. publish-assets needs the build jobs, so a failed gate
blocks publication automatically.

## Validation of the gate itself

- Structural, positive: PASS on the complete tree (143 Monaco
  files, 41 core modules, 16 skills).
- Structural, negative (vendor renamed away — the exact 6.2.0
  scenario): FAIL with 16 itemised missing entries, exit 1.
- Functional, positive (dev rig: stock Electron 45.5.0 + the
  current source tree): 10/10 steps PASS.
- Functional, negative (vendor removed): the Monaco step FAILS
  and the gate reports FALHOU — it would have blocked 6.2.0.
- Regression: tests/qa6.js (suite-green) asserts the tools exist,
  the workflow invokes them, and the structural verifier passes
  the full tree and rejects the vendor-less tree.
- The packaged-artifact runs (all platforms) execute in the
  6.2.1 release pipeline; per-platform results are recorded in
  the FINAL_REPORT (structural vs functional kept distinct).

## Artifact audit method (per platform)

For each published artifact the structural verifier runs against
the unpacked resources/app produced by the same CI job that
builds the installer/archive (win-unpacked, linux-unpacked,
macOS .app bundle). Installers themselves (NSIS/DMG/DEB/
AppImage) are containers of that same tree; the Windows
functional gate additionally executes the built executable.


## Release-phase results — v6.2.1 (2026-12-01)

- CI on the tagged commit 9f16a254: SUCCESS on ubuntu-latest,
  windows-2022 and macos-latest; secret-scan SUCCESS.
- Release pipeline (run 46770501179):
  - Attempt 1: build-windows SUCCESS (suite + build + structural
    gate + FUNCTIONAL gate on the packaged app), build-linux
    SUCCESS (suite + build + structural gate), build-macos-arm64
    FAILED at the suite step (intermittent failure, OBS-001 —
    identical code passed the CI macOS job minutes earlier),
    build-macos-x64 queued (macos-13 runner capacity).
  - The run was cancelled and the failed jobs re-run (attempt 2):
    build-macos-arm64 SUCCESS, publish-assets SUCCESS.
  - build-macos-x64 remains queued at publication time; its
    assets attach automatically when a runner is assigned (the
    same pattern as 6.2.0, whose release also shipped without
    Intel assets initially). The website states this openly.
- Published release v6.2.1 (2026-12-02T00:32:42Z): 11 assets —
  Windows Setup (SHA-256 9913553d...7449), Windows Portable ZIP,
  Linux AppImage/DEB/tar.gz, macOS arm64 DMG/ZIP, SHA256SUMS for
  all three platforms and SBOM.spdx.json (SPDX-2.3, generated
  from src/package-lock.json; 17 packages incl. monaco-editor
  and the xterm packages). The published SHA256SUMS-windows.txt
  matches the API-reported asset digests exactly.
- Real installation (author's PC, 2026-12-01): previous install
  and user data backed up first (rollback copy preserved);
  Setup downloaded from the PUBLIC release and its SHA-256
  verified against the published sums before installing;
  installer exit 0; registry DisplayVersion 6.2.1; installed
  package.json 6.2.1; renderer/vendor present in the installed
  app (monaco loader + xterm). Functional gate against the
  INSTALLED executable: 10/10 PASS. Real-profile launch: opens
  with the existing project registry intact, quits cleanly,
  0 residual processes. The Null Signal project was never opened
  or modified.
- The 6.2.0 release page now carries a FIXED note pointing to
  v6.2.1 (original warning preserved for the record), and the
  website Download Center banner was removed only after the
  corrected distribution was published and validated.
