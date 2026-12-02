# Independent Audit — Muse Studio V 6.2.1 Public Claims

- **Auditor role:** independent reviewer, fresh context, no stake in the outcome.
- **Repository:** `ViniRChaves/muse-studio-v` (GitHub).
- **Audit date (UTC):** 2026-12-02 (~00:32–00:45 UTC).
- **Sources:** GitHub REST API via the connector helper (`gh.py`), the release download URLs themselves, and the live GitHub Pages site (rendered pages + the `gh-pages` branch source via API). The repository and the release were **not** modified.

---

## Point 1 — Release v6.2.1 exists, is published, and Windows digests match SHA256SUMS-windows.txt

**Verdict: CONFIRMED**

Evidence:
- `GET /repos/ViniRChaves/muse-studio-v/releases/tags/v6.2.1` → `tag_name: v6.2.1`, `draft: false`, `prerelease: false`, `published_at: 2026-12-02T00:32:42Z`, https://github.com/ViniRChaves/muse-studio-v/releases/tag/v6.2.1
- 11 assets: `Muse-Studio-V-Windows-Setup.exe`, `Muse-Studio-V-Windows-Portable.zip`, `Muse-Studio-V-macOS-arm64.dmg`, `Muse-Studio-V-macOS-arm64.zip`, `Muse-Studio-V-Linux-x86_64.AppImage`, `Muse-Studio-V-Linux-amd64.deb`, `Muse-Studio-V-Linux-x86_64.tar.gz`, `SHA256SUMS-windows.txt`, `SHA256SUMS-macos-arm64.txt`, `SHA256SUMS-linux.txt`, `SBOM.spdx.json`. **Note: there are no macOS Intel (x64) assets** (see Point 7).
- Windows digest comparison (API `digest` field vs. the published `SHA256SUMS-windows.txt`, fetched from https://github.com/ViniRChaves/muse-studio-v/releases/download/v6.2.1/SHA256SUMS-windows.txt):
  - `Muse-Studio-V-Windows-Setup.exe` — API: `sha256:9913553d10297b1d2a7c00b369bdca977050d028fc052c37ec3ae75b0a8d7449`; sums file: `9913553d10297b1d2a7c00b369bdca977050d028fc052c37ec3ae75b0a8d7449` → **match**.
  - `Muse-Studio-V-Windows-Portable.zip` — API: `sha256:8e372f56881df1a66aa9f27ce55bd0726863d744d85b493ec4b5aae84e3a5514`; sums file: `8e372f56881df1a66aa9f27ce55bd0726863d744d85b493ec4b5aae84e3a5514` → **match**.

## Point 2 — CI and secret-scan on the commit the v6.2.1 tag points to

**Verdict: CONFIRMED**

Evidence:
- Tag ref `refs/tags/v6.2.1` → annotated tag object `181fd832411d0eacdb64d3e1c75be70eda35fcfe` → target commit **`9f16a254fa26279fcb207407169a502079a9817f`** (tagger date 2026-12-01T23:31:00Z).
- CI run **46769968633** (`head_sha` = the tag commit, triggered by the push to `main`): conclusion **success**; jobs `test (ubuntu-latest)` success, `test (windows-2022)` success, `test (macos-latest)` success.
- secret-scan run **46769968436** (same commit, push to main): **success**. A second secret-scan run **46770501177** on the tag push: **success**.
- Precision note: the CI workflow triggers on branch pushes, not on tag pushes, so the green CI run for this commit is the `main`-push run on the identical SHA; no separate CI run was triggered by the tag itself.

## Point 3 — Tagged tree: version, gen-vendor.js Windows safety, release-gate wiring

**Verdict: CONFIRMED**

Evidence (all read at ref `9f16a254fa26279fcb207407169a502079a9817f`):
- `src/package.json` → `"version": "6.2.1"`.
- `src/tools/gen-vendor.js`, line 12: `const SRC = path.dirname(__dirname);` — the root is computed with `path.dirname`, which is separator-correct on Windows. (No forward-slash regex on `__dirname` remains in the file.)
- `.github/workflows/release.yml` invokes the gate tools:
  - `node src/tools/verify-package.js dist-eb/win-unpacked/resources/app` (Windows job)
  - `node src/tools/functional-gate.js "dist-eb/win-unpacked/Muse Studio V.exe" gate-work` (Windows job)
  - `node src/tools/verify-package.js dist-eb/linux-unpacked/resources/app` (Linux job)
  - `node src/tools/verify-package.js "$(ls -d dist-eb/mac*/Muse\ Studio\ V.app/Contents/Resources/app | head -1)"` (both macOS jobs)
  So the structural verifier runs in all four build jobs and the functional gate runs in the Windows job, as designed.

## Point 4 — v6.2.0 release notes carry both the original warning and the later "fixed in v6.2.1" note

**Verdict: CONFIRMED**

Evidence: `GET /releases/tags/v6.2.0` body begins with a prepended banner, in EN and PT: *"✅ FIXED — v6.2.1 is available (2026-12-01): the defect described below was corrected in v6.2.1, whose packages passed a permanent Release Integrity Gate… Please upgrade to v6.2.1. The original notice is kept below for the historical record."* Below it, the original notice is intact: *"## ⚠️ KNOWN ISSUE — 6.2.0 desktop builds: code editor and interactive terminal do not load"* with the full explanation (missing `renderer/vendor/`, editor opens empty, terminal cannot render, "no data loss was identified in the scenarios we investigated"). Both texts coexist, as claimed.

## Point 5 — Website (EN + PT): download links point to v6.2.1; 6.2.0 known-issue banner gone

**Verdict: CONFIRMED**

Evidence:
- Live pages fetched 2026-12-02 ~00:40 UTC: https://vinirchaves.github.io/muse-studio-v/ shows "Public release 6.2.1 Polish & Reliability"; https://vinirchaves.github.io/muse-studio-v/pt/ shows "Versão pública 6.2.1 Polish & Reliability". Neither rendered page contains any 6.2.0 warning banner.
- Source check on the `gh-pages` branch (`index.html`, 20,569 bytes; `pt/index.html`, 21,420 bytes): each page contains exactly 7 release-download links, **all** under `…/releases/download/v6.2.1/` (Windows Setup + Portable, macOS arm64 DMG + ZIP, Linux AppImage + DEB + tar.gz). Occurrences of `6.2.0`: **0** in both files; `KNOWN ISSUE`: 0; `known-issue`: 0.
- The site also states, in its status table, that "macOS Intel is still queued in CI and will be attached to the release when built" — consistent with the asset list (Point 7).

## Point 6 — SBOM.spdx.json spot-check

**Verdict: CONFIRMED**

Evidence: downloaded https://github.com/ViniRChaves/muse-studio-v/releases/download/v6.2.1/SBOM.spdx.json (16,575 bytes). The downloaded file's own SHA-256, `00bcda62999dc3fd45b813ddbdd210e87734e8d1cd3674c6620b195b9d5d1fd3`, equals the API-reported asset digest. The file parses as **valid JSON**; `spdxVersion: "SPDX-2.3"`, `dataLicense: "CC0-1.0"`, document name `muse-studio-v-6.2.1-sbom`, created `2026-12-02T00:32:30Z` by "Tool: muse-studio-release-pipeline (from package-lock.json)". It lists 17 packages, including the 6.2.1 runtime assets **`monaco-editor` 0.58.0** and **`@xterm/xterm` 6.0.0** (plus `@xterm/addon-fit` 0.11.0), each with registry download locations and SHA-512 checksums.

## Point 7 — Claims in docs/RELEASE_NOTES_6.2.1.md contradicted by the evidence

**Verdict: CONTRADICTED (one material claim); remaining claims consistent or unverifiable**

Read from the tagged tree (`docs/RELEASE_NOTES_6.2.1.md` @ `9f16a254`).

**Contradicted — "complete distributions on all platforms" / macOS Intel availability:**
- The notes state under "What was fixed": *"Packaging (P0): complete distributions on all platforms, verified by the new integrity gate"*, and the platform table lists *"macOS (Apple Silicon / Intel) | Experimental — CI-built and content-verified by the integrity gate"*.
- The published release contains **no macOS Intel assets at all** (asset list in Point 1: only `macOS-arm64` DMG/ZIP; the only macOS checksum file is `SHA256SUMS-macos-arm64.txt`).
- The release workflow run **46770501179** (created 2026-12-01T23:30:55Z) shows `build-windows`, `build-linux`, `build-macos-arm64` and `publish-assets` completed/success, while **`build-macos-x64` was still `queued`** at audit time (~70 minutes after the release was published). The workflow file explains why this is possible: `publish-assets` declares `needs: [build-windows, build-linux, build-macos-arm64]` only; Intel is handled by a separate `publish-macos-x64` job that had not run.
- Consequence: as published, the release is **not** a complete distribution for Intel Macs, and the claim that the gate "blocks any incomplete release from being published" did not hold for the platform set — publication proceeded without one of the four build jobs. (The project website, to its credit, discloses the Intel delay honestly; the release notes do not.)

**Consistent with the evidence gathered:**
- "The 6.2.0 release notes carry a known-issue warning pointing here" — confirmed (Point 4).
- Gate description ("structural content verification on every platform plus a functional test that runs the packaged app") — matches the workflow wiring (Point 3), with the caveat above about what publication actually waited for.
- "54 automated test files, all passing" — the passing part is consistent with CI run 46769968633 (all three OS jobs green on the tagged commit); the exact file count (54) was not independently verifiable from the API data gathered.

**Unverifiable from the sources available to this audit (not contradicted):**
- Behavioral claims that require running the software: bridge late-reply recovery, the 20-cycle shutdown battery figures, emergency-editor behavior, and "upgrading preserves projects, settings, checkpoints and Muse pairing (the previous install is kept for rollback)". These rest on the project's own `docs/qa/` reports, which this audit did not re-execute.

**Additional observation (website, outside the release notes):** both website pages state "48 automated test files, all passing" in the Tests & CI row, while the 6.2.1 release notes state 54. One of the two numbers is stale; the website figure appears not to have been updated for 6.2.1.

---

## Overall conclusion

The core of the 6.2.1 release checks out against primary sources: the release is real and published, its Windows checksums match the published sums file exactly, the tagged commit is the one whose CI (all three OS jobs) and secret-scan are green, the tagged tree carries version 6.2.1 with the Windows-safe `path.dirname` fix in `gen-vendor.js`, the integrity-gate tools are genuinely wired into the release workflow, the 6.2.0 notes preserve the original warning under a clear "fixed in v6.2.1" banner, the website (EN and PT) points all downloads at v6.2.1 with the warning banner removed, and the SBOM is a valid SPDX-2.3 document whose own digest matches and which lists the Monaco and xterm assets.

One material discrepancy stands: **the release was published without any macOS Intel (x64) build** — the `build-macos-x64` job was still queued when `publish-assets` completed — which contradicts the release notes' claim of "complete distributions on all platforms" and their macOS "(Apple Silicon / Intel)" row, and shows the integrity gate, as wired, does not block publication of an incomplete platform set. Until the Intel assets are attached, that claim should be read as aspirational, not factual.
