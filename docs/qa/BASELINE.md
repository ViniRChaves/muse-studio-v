# BASELINE — POLISH & RELIABILITY (pre-audit state)

Recorded 2026-12-01 before any audit change. All values verified live.

## Versions and state
- Installed on the user's Windows PC: **6.2.0** (resources/app/package.json
  of %LOCALAPPDATA%/Programs/Muse Studio V), installed from the public
  v6.2.0 Setup; the 6.1.0 install remains beside it as rollback.
- Source version: src/package.json = 6.2.0. Target of this mission: 6.2.1.
- GitHub: main = public-ready = d22a3f1e (COMMUNITY LAUNCH EXECUTION
  report). Branches: main, public-ready, foundation, gh-pages, ci-diag2
  (diagnostic; its run ended as a runner-acquisition failure — no test
  data produced; branch to be removed after this audit's macOS work).
- Device repo (~/muse-studio-nexus): branch public-ready, clean tree,
  HEAD f215296 (local FINAL GATE commits; GitHub carries the EXECUTION
  report file docs/COMMUNITY_LAUNCH_REPORT.md — reconciled at publish).
- Releases: v6.2.0 (11 assets; macOS Intel still queued in run
  46710322663), v6.1.0, v6.0.0.
- Workflows: ci.yml, release.yml, secret-scan.yml.
- Audit branch: **polish-reliability** (created from public-ready).
- Backup: ~/backups/muse-studio-polish-pre-20261201.tar.gz (304 MB,
  sha256 3a796cec3d4d7694ec17d1a0943fd0d0f05b566dfb85fea21f7a9b7290594a93),
  repo tree excluding node_modules/dist-eb/.git. User data (projects,
  settings, pairing) untouched by this mission's fixtures; all audit
  tests use isolated profiles and temp workspaces.

## Baseline test suite (device, WSL2 Ubuntu 24.04, Node via ~/node)
- Command: cd src && npm test
- Result: **48 test files, ALL PASS, exit 0** (pr4: 19 PASS in its group;
  full log /tmp/suite-baseline.log on the device at audit start).
- Test groups present: a1-a9, adv1-adv2, f1-f8, m1-m7, n1-n9, pr1-pr4,
  ql, v2-v8, v10, run/run-all harness.

## Architecture snapshot (from the code, not the README)
- Electron 45.5.0 app: src/main.js (389 lines, IPC surface), preload.js,
  renderer (index.html with 334 element ids, app.js 1413 lines with 299
  addEventListener calls, i18n.js PT/EN/ES, style.css + tokens.css).
- 41 core modules in src/core/: auditlog, automation, benchmark, brand,
  bridge, builds, checkpoints, context-engine, context, db, diagnostics,
  diff, doctor, exporter, extensions, files, gamestudio, git, guardian,
  intelligence, longtasks, markdown, modes, perf, permissions, platform,
  png, providers, quality, search, secretscan, skills, teams, templates,
  term, tools, updates, visual, workspace, worktrees, zip.
- Bridge v3: app-side client src/core/bridge.js (81 lines) + WSL watcher
  bridge/bridge-watcher.js (210 lines) driving the official Gadget SDK
  CLI (musegadget send-user-msg --session-id --wait). File-based IPC:
  inbox/outbox/status/cancel/sessions + events.jsonl + heartbeat.json.
  Deployed copy: C:/Users/vinic/Desktop/Desktop/MUSE-STUDIO/bridge
  (systemd --user muse-bridge.service).

## P1 incident under investigation (from real use, 2026-12-01)
Deployed bridge events.jsonl, task task-mx4z1mq6-2c7cea:
- 19:26:49.038Z task_received (project proj-114-principal)
- 19:26:49.158Z task_sent (session 737fcbd9-…)
- 19:31:53.498Z task_error: "Sent to your Muse, but got no answer: the
  reply stream failed (ConnectionError)" — 304 s after send.
- 19:31:53.499Z task_done ok:false
The Muse turn DID complete: the reply exists in the Muse chat at
~19:33Z, about 90 s AFTER the bridge declared the error. Full analysis
in BRIDGE_RELIABILITY_REPORT.md.
