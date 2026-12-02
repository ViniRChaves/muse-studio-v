# Muse Studio V 6.2.2 — Patch release

An independent, open-source desktop IDE with experimental Muse integration, project memory, agentic workflows, and creative tools.

**This is a patch release. No product code changed and no features were added.**

## What this release is for

6.2.1 closed with one open observation (OBS-001): the test suite failed intermittently on macOS CI runners and passed on re-runs. After publication, the failing test was identified from the job logs (issue #3, with community help): a measurement race in the bridge crash-recovery test — the watcher marks a task `working` before spawning its detached child process, and the test read the delivery counter before the child's first (and only) delivery had been recorded; under load the no-resend comparison failed with zero resends. The product behavior was correct in every failure.

6.2.2 ships the corrected test (assertion unchanged; the snapshot is now taken after the first delivery is recorded), so the published packages match the repository and the public record is exact.

## Validation

- Reproduced pre-fix under CPU load: 4 failures in 15 runs, identical signature.
- Post-fix: 15/15 runs pass under the same load; full suite (54 files) green.
- GitHub CI on the fix commit: green on Windows, macOS and Ubuntu in two consecutive attempts.
- This release passed the same Release Integrity Gate as 6.2.1 (structural verification on every platform plus a functional test that runs the packaged app).

## Honest platform status

| Platform | Status |
|---|---|
| Windows 10/11 x64 | **Supported** — validated end to end, Muse integration via WSL2 |
| macOS Apple Silicon | **Experimental** — CI-built and content-verified by the integrity gate; not yet run on a real Mac |
| macOS Intel | **Pending** — build still queued in GitHub CI (runner capacity); the packages attach to this release automatically when built |
| Linux x86_64 | **Experimental** — CI-built and content-verified; suite green; GUI not run in the build environment |

Builds are **not code-signed**: Windows SmartScreen and macOS Gatekeeper warn on first launch. Full matrix: `docs/PLATFORM_SUPPORT.md`.

Upgrading preserves projects, settings, checkpoints and Muse pairing. Verify the SHA-256 checksums attached to this release.
