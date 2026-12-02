# Muse Studio V 6.2.1 — POLISH & RELIABILITY

An independent, open-source desktop IDE with experimental Muse integration, project memory, agentic workflows, and creative tools.

**This is a reliability release. No new features — every known defect found in a full audit of 6.2.0 was reproduced, fixed at the root cause, regression-tested and re-validated.**

## Why this release exists

The 6.2.0 public packages shipped **without the Monaco editor and the xterm terminal frontend** — a packaging defect (a git ignore rule kept the vendor tree out of the repository CI builds from). The editor fell back to a plain text area and the terminal could not render. 6.2.1 fixes the pipeline itself: vendor files are now generated at build time from lockfile-pinned dependencies, and a permanent **Release Integrity Gate** — structural content verification on every platform plus a functional test that runs the packaged app — blocks any incomplete release from being published. The 6.2.0 release notes carry a known-issue warning pointing here.

## What was fixed

- **Packaging (P0)**: the distribution defect is fixed and every published package is verified by the new integrity gate. **macOS Intel packages are still in the GitHub CI queue** (runner capacity) and will be attached to this release when that build finishes — every other platform listed below is complete.
- **Bridge reliability**: if the Muse reply stream fails mid-task, the late reply is recovered through the official subscription interface — the task is never resent — or the task ends in an honest "uncertain" state with clear guidance instead of a raw error.
- **Shutdown**: closing the app with terminals open no longer hangs or leaves orphaned processes (20-cycle battery: 0 errors, 0 residual processes, no memory growth).
- **Editor**: emergency fallback activates on every Monaco failure with content preserved and a working retry; model collisions that broke file opening after tab restore are fixed; models are disposed correctly (no accumulation across projects).
- **Terminal**: a failed terminal mount no longer orphans its backend session.
- **Chat**: sent messages no longer resurrect as drafts; Markdown tables and ordered lists render; the renderer passed an XSS battery.
- **Layout**: small windows (down to 800x600, and high-DPI equivalents) keep every essential control reachable.
- **Clarity**: restore dialogs state exactly what a full restore removes; project-name sanitisation is reported, not silent.

## Honest platform status

| Platform | Status |
|---|---|
| Windows 10/11 x64 | **Supported** — validated end to end, Muse integration via WSL2 |
| macOS Apple Silicon | **Experimental** — CI-built and content-verified by the integrity gate; not yet run on a real Mac |
| macOS Intel | **Pending** — build still queued in GitHub CI (runner capacity); the packages attach to this release automatically when built |
| Linux x86_64 | **Experimental** — CI-built and content-verified; suite green; GUI not run in the build environment |

Builds are **not code-signed**: Windows SmartScreen and macOS Gatekeeper warn on first launch. Full matrix: `docs/PLATFORM_SUPPORT.md`. Gadget SDK posture: `docs/GADGET_SDK_COMPLIANCE.md`.

## Evidence

54 automated test files, all passing. Audit trail: `docs/qa/` — BUG_REGISTER (every defect, root cause, fix, validation), BRIDGE_RELIABILITY_REPORT, PROCESS_LIFECYCLE_REPORT, MEMORY_AND_PERFORMANCE_REPORT, RELEASE_INTEGRITY_REPORT, FINAL_REPORT. No data loss was identified in the scenarios investigated; upgrading preserves projects, settings, checkpoints and Muse pairing (the previous install is kept for rollback).

Verify the SHA-256 checksums attached to this release.
