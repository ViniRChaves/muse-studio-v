# FINAL REPORT — POLISH & RELIABILITY (6.2.1)

Consolidated final report of the full audit of Muse Studio V.
All numbers are measured values from the audit runs. Categories
of tests are reported separately and never summed.

- VERSÃO INICIAL: 6.2.0
- VERSÃO FINAL: 6.2.1
- BUGS ENCONTRADOS: 16 (BUG-001..BUG-016) + 1 observation (OBS-001, intermittent macOS CI failure — not a product bug)
- BUGS CORRIGIDOS: 16
- BUGS PENDENTES: 0 known product bugs. Open items: OBS-001 under observation; macOS Intel build still queued in GitHub CI (runner capacity) — its packages attach to the release automatically when built
- CONTROLES INTERATIVOS INVENTARIADOS: 334 static element ids; 178 interactive elements with ids; 368 interactive elements in the live DOM (plus dynamic, state-dependent controls, 6 context menus, the modal system and the Monaco subsystem)
- CONTROLES EFETIVAMENTE TESTADOS: the interactive surface was exercised by area/flow — interaction matrix (31 areas), Cycle 2/3 audits (chat, editor, terminal, shutdown, themes, resolutions), the automated suite (54 files) and the packaged-app gates. No claim is made of individually exercising every dynamic control
- COBERTURA REAL: full coverage of the main flows (projects, editor, terminal, chat/bridge, checkpoints, settings, export, update) in isolated fixtures; platform coverage differs per platform (see PLATFORM_TEST_REPORT)
- RAM ANTES: fresh instance 5 processes / 555.3 MB; project + terminals 9 processes / 663.9 MB; closing with a PTY open HUNG, leaving 5 processes / ~340-440 MB resident
- RAM DEPOIS: 20-cycle battery — idle 397-513.8 MB (settles 397-448 MB; cycle 20: 441.4 MB), working 680.3-830.6 MB (mean 741.9 MB), no growth trend; 30-min soak declined 641.2 MB to a ~250 MB plateau
- CPU ANTES / CPU DEPOIS: not measured with a comparable methodology in this audit (instrumentation covered process counts and working set); no CPU claim is made
- PROCESSOS RESIDUAIS ANTES: shutdown with a PTY open hung indefinitely (5 processes left)
- PROCESSOS RESIDUAIS DEPOIS: 0 in every measured scenario (battery 20/20, soak, functional gate, real installation)
- CICLOS DE ABERTURA E ENCERRAMENTO: 20/20 complete cycles, 0 errors, graceful exit ~1.0 s per cycle
- RESULTADOS DOS TESTES PROLONGADOS: 30-minute soak, 15 samples at 2-minute intervals, process count constant (9), working set declining to a plateau, clean exit with 0 residuals
- BRIDGE: BUG-001 fixed and deployed to the production bridge: late replies are recovered through the official subscription interface without resending; unrecoverable interruptions end in an honest "uncertain" state. Fault injection 10/10 (qa2). Post-deploy real regression task answered correctly in ~10 s. Honest limit: the official subscription is live-only (no replay), so a reply completed entirely inside a drop/resubscribe gap cannot be recovered and yields "uncertain"
- MONACO: renders in the packaged 6.2.1 and in the installed app (functional gate 10/10 in CI and on the author's PC); emergency editor activates on any failure with content preserved and working retry; model lifecycle fixed (BUG-012/013/015)
- TERMINAL PTY: xterm mounts and executes in the packaged and installed app; shutdown teardown fixed (BUG-011: before-quit teardown + owned-tree termination on Windows); no orphan sessions on mount failure (BUG-009)
- SEGURANÇA: gitleaks over full history — 3 findings, all pre-existing planted fake fixtures in test files; no real credential ever committed. Renderer XSS battery passes (escape-first). GitHub Secret Scanning + Push Protection enabled. No security control was disabled to pass any test
- EXPERIÊNCIA DO USUÁRIO: narrow-window mode validated at 800x600 (no horizontal overflow, center pane 355 px, drawer navigation); 5 themes apply live; DPI equivalents validated by emulation (150%); restore dialogs state consequences; sanitisation is reported; failure states explain and offer a path (emergency editor, uncertain-state guidance)
- AUDITORIA INDEPENDENTE: performed by a fresh-context reviewer over the final public artifacts (2026-12-01). 6 of 7 verification points CONFIRMED (release + digests, CI/secret-scan on the tagged commit, tagged tree incl. the Windows-safe gen-vendor fix and gate wiring, 6.2.0 annotation, website EN+PT, SBOM). 1 point CONTRADICTED: the release notes claimed "complete distributions on all platforms" and listed macOS Intel while the Intel build was still queued — CORRECTED in the release notes file and in the published release body on the same day; the website already disclosed the queue honestly. Full report: docs/qa/INDEPENDENT_AUDIT.md
- WINDOWS: built, artifact-inspected (structural gate), suite green, functional gate executed on the packaged app in CI AND on the installed app, real-user validated (author PC installation)
- macOS: arm64 built, artifact-inspected, suite green in CI; NOT executed, NOT real-user validated (Experimental). Intel: build queued in CI at publication; attaches automatically when built
- LINUX: built, artifact-inspected, suite green in CI; NOT executed, NOT real-user validated (Experimental)
- CI: on the tagged commit 9f16a254 — SUCCESS on ubuntu-latest, windows-2022, macos-latest; secret-scan SUCCESS. Release pipeline attempt 1: Windows + Linux green incl. gates; macOS arm64 hit OBS-001 and passed on the failed-jobs re-run (attempt 2)
- GITHUB: main at 9f16a254 (release) + documentation commits; annotated tag v6.2.1; no force push; MIT license unchanged; 6.2.0 keeps its historical warning plus a FIXED note pointing to 6.2.1
- RELEASE: v6.2.1 published 2026-12-02T00:32:42Z with 11 assets (Windows Setup/Portable, Linux AppImage/DEB/tar.gz, macOS arm64 DMG/ZIP, SHA256SUMS x3, SBOM.spdx.json). Published SHA256SUMS match the API asset digests. Windows Setup SHA-256: 9913553d10297b1d2a7c00b369bdca977050d028fc052c37ec3ae75b0a8d7449
- WEBSITE: Download Center EN+PT updated to 6.2.1 (links + sizes verified against the release assets); the 6.2.0 known-issue banner was removed only after the corrected distribution was published and validated; status table corrected (54 test files)
- INSTALAÇÃO LOCAL: installed on the author's PC from the PUBLIC release after SHA-256 verification; installer exit 0; registry DisplayVersion 6.2.1; vendor present in the installed app; functional gate on the installed executable 10/10; real profile opens with the project registry intact and quits with 0 residual processes; the Null Signal project was never opened or modified
- ROLLBACK: previous install (6.2.0) and user data backed up before installation (pty-probe/rollback-620, 397 MB) and preserved; rollback = restore the backed-up program folder / reinstall the 6.2.0 Setup, which remains published
- LIMITAÇÕES: macOS Intel packages pending CI capacity; macOS/Linux GUIs never executed on real hardware; OBS-001 (intermittent macOS CI suite failure) unidentified and under observation; the bridge recovery cannot recover a reply completed entirely inside a subscription gap (live-only subscription, no replay — ends as "uncertain" by design); CPU was not instrumented comparably; no data loss was identified in the scenarios investigated (not an absolute guarantee)
- STATUS FINAL: READY (with the macOS Intel distribution pending CI capacity, disclosed in the release notes and on the website)

## ADDENDUM (2026-12-01, post-release) — OBS-001 RESOLVED
- The intermittent macOS CI failure was identified (by @001005HS, issue #3, from the failed jobs' logs) as a measurement race in src/tests/f3.js step 8: the watcher writes 'working' before spawning the detached musegadget child, whose delivery record lands only when its Node starts; the test photographed the counter too early and, under load, compared 1 !== 0 after the kill — zero resends in every failure; product behavior was correct throughout.
- Reproduced locally under CPU load pre-fix (4 failures / 15 runs, identical signature); fixed in commit 888d2609 (test sequencing only; assertion unchanged, now exactly 1 === 1); post-fix 15/15 runs pass under the same load and CI run 46791862171 is green on all three OS jobs in two consecutive attempts. Full record: BUG_REGISTER (OBS-001). The ci-diag2 diagnostic branch was deleted.
- No product code changed; the published 6.2.1 binaries are unaffected and no new version was cut for a test-only fix. The macOS Intel (x64) release build remains queued in GitHub CI (runner capacity) and is still disclosed as pending in the release notes and on the website.
