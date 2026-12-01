# Muse Studio V 6.2.0 — PUBLIC READY · Cross-Platform Edition

An independent, open-source desktop IDE with experimental Muse integration, project memory, agentic workflows, and creative tools.

## What's new

- **Installers for everyone**: self-contained packages built by CI — Windows Setup + Portable ZIP, macOS DMG (Apple Silicon and Intel), Linux AppImage + DEB + tar.gz. Verify the SHA-256 checksums attached to this release.
- **Setup Wizard** on first launch (PT/EN/ES), with **Explore Mode** — the full local workspace, no Muse account needed.
- **Agent Review Center**: per-file checkpoint diffs and per-file restore.
- **Connection Doctor** and **Update Center** in the Diagnostics Center.
- **Platform Adapter** + a modular **Agent Provider Interface** (Muse Gadget Adapter is the only implementation).
- **CI green on Windows, macOS and Ubuntu**, including a real CRLF parsing bug fix (skill files saved on Windows).
- 48 automated test files, all passing. Website redesigned in EN and PT.

## Honest platform status

| Platform | Status |
|---|---|
| Windows 10/11 x64 | **Supported** — validated end to end, Muse integration via WSL2 |
| macOS (Apple Silicon / Intel) | **Experimental** — CI-built; not yet run on a real Mac; integration not tested |
| Linux x86_64 | **Experimental** — CI-built; suite green; GUI not run in the build environment |

Builds are **not code-signed**: Windows SmartScreen and macOS Gatekeeper warn on first launch. Full matrix: `docs/PLATFORM_SUPPORT.md`. Gadget SDK posture: `docs/GADGET_SDK_COMPLIANCE.md`.

## Notes

- Your data folder is never deleted by updates.
- The Muse integration is experimental by nature: the Gadget SDK is not a developer platform. Each user pairs their own account; the app never handles credentials.
- Not affiliated with or endorsed by Meta. MIT license covers this project's code only.
