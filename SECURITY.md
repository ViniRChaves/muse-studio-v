# Security Policy

## Reporting a vulnerability

Please report security issues privately to the maintainer via GitHub (repository: `ViniRChaves/muse-studio-v`, "Security" tab / private vulnerability reporting) instead of opening a public issue. Include the affected version, a description, and reproduction steps. There is no bug bounty; reports are handled on a best-effort basis by a single maintainer.

## Security model — stated honestly

- **Local-first.** Projects, sessions, settings and checkpoints live on the user's machine (`%APPDATA%\muse-studio`). The app has no telemetry and no account of its own.
- **The only egress** is the bridge: task files in a local folder, delivered by a small Node watcher to the user's own Muse through the official Muse Gadget SDK (`musegadget send-user-msg`). Nothing else in the app makes network requests on the user's behalf.
- **Guardian 2.0** enforces permission profiles on every operation the IDE itself performs through its IPC surface (reads, writes, deletes, execution, external reads, network opens), and keeps a local audit log of sensitive operations and denials. **It is not a sandbox over Muse itself**: actions Muse takes directly on the paired device through the Gadget SDK are governed by the SDK and the user's Muse account, not by this app. See `docs/FOUNDATION_GUARDIAN.md`.
- **Time Machine 2.0** checkpoints exclude credential-like files by policy (`.env*`, private keys, `.npmrc`, …) and verify integrity by SHA-256 before restoring.
- **Exports** are scanned for possible secrets (masked findings only — values are never printed or logged) and require explicit confirmation when findings exist.
- **Electron hardening**: `contextIsolation: true`, `nodeIntegration: false`, sandboxed renderers, a Content Security Policy, navigation guards, and privileged operations only through validated IPC handlers.
- **No credentials in the repo.** Secret scanning (gitleaks) runs in CI and as a pre-commit hook; GitHub Secret Scanning and Push Protection are enabled. A full audit record is in `docs/PRIVACY_AUDIT_2026-12-01.md`.

## Supported versions

Only the latest release receives security fixes. The embedded Electron is kept on a security-supported line (45.x in 6.1.0).
