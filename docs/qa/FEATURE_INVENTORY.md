# FEATURE INVENTORY — Muse Studio V 6.2.0 (audit basis)

Built 2026-12-01 from the real code: src/main.js exposes **179 IPC
channels** (studio:*), the renderer has **334 element ids** and 299
addEventListener wirings, and src/core/ holds **41 modules**. Areas:

## Shell & session
- Welcome view + app view; Setup Wizard (6 steps, PT/EN/ES); Explore
  Mode; settings get/set (themes, language, layout); notifications
  (list/add/read/clear); app-info/quit/fullscreen/new-window.
  Modules: platform, modes, brand. Channels: app-info, app-quit,
  settings-*, notify-*, setup-info, is-fullscreen, toggle-fullscreen.

## Projects & Home
- Create (blank/dir/template), open, close checks, recent list, remove,
  delete from disk, duplicate, import from git, metadata, home data.
  Templates incl. Godot 4. Modules: workspace, templates.
  Channels: project-*, projects, projects-home, create, delete.

## Editor (Monaco)
- Open/edit/save, tabs, diagnostics, format, diff view, markdown
  preview. Modules: diff, markdown. Channels: read, write, diff, md,
  editor-diagnose, editor-format, tree, list-dir, search, watch.

## File explorer
- Create file/dir, rename, move, copy, duplicate, copy-in, trash, stat,
  reveal, pick-file. Module: files (+ guardian path checks).
  Channels: file-*, dir-create, reveal, pick-file.

## Muse integration (chat & agent)
- Sessions (create/rename/folder/favorite), chat send/poll/cancel/
  history/search/clear/delete-message, attachments via bridge images,
  active-task tracking. Bridge v3 (core/bridge.js + WSL watcher):
  queued/sent/working/done/error/timeout/interrupted/deduplicated
  states, honest cancel phases, heartbeat, events log.
  Channels: chat-*, session-*, bridge-diag, bridge-ensure,
  open-bridge-dir, tasks-global, tasks-history, status, events.

## Teams & long tasks & autopilot & automation
- Multi-role teams (roles, create, dispatch, poll, cancel, reassign,
  report), long tasks (create/list/control), autopilot
  (create/state/progress), automations (create/list/toggle/remove/
  runs/open). Modules: teams, longtasks, automation.

## Context Engine & Project Memory
- Indexing, search, memory CRUD + health + obsolete detection.
  Modules: context-engine, context, intelligence.
  Channels: ctx-index, ctx-search, memory-*, intel-analyze.

## Skills & extensions
- Skills list/install/run/test/validate/toggle/trust/suggest/runs;
  extensions create/list/install-zip/export/remove.
  Modules: skills, extensions. Channels: skills-*, ext-*.

## Time Machine (checkpoints)
- Create/list/diff/file view/restore/restore-file/remove/prune/verify.
  Module: checkpoints (+ diff). Channels: checkpoint-*.

## Agent Review Center
- Task<->checkpoint association, changed-file detection, inline/side
  diffs, selective restore, export. Built on checkpoints/diff/exporter.

## Guardian & security
- Guardian get/set, permissions model, secret scanning, audit log.
  Modules: guardian, permissions, secretscan, auditlog.

## Terminal
- Line terminal + PTY sessions (open/write/resize/close/list),
  interrupt, availability probe. Module: term.
  Channels: term, term-line, term-raw, term-open/close/list,
  term-interrupt, term-pty-*.

## Game Studio & Pixel Art
- Game health checks, builds (detect/run/history), dev server
  (start/stop/logs), PNG tooling. Modules: gamestudio, builds, png.
  Channels: game-health, builds-*, devserver-*.

## Quality Lab
- Detect/run/runs. Module: quality. Channels: quality-*.

## Export Center
- Export zip/assets/conversation/preview/reveal + history.
  Module: exporter. Channels: export-*.

## Connection Doctor & diagnostics & updates
- Doctor run, diagnostics center + sanitized report, benchmark
  (info/record/score), perf measure, visual capture/compare/diff/list,
  updates check. Modules: doctor, diagnostics, benchmark, perf,
  visual, updates. Channels: doctor, diag-center, diag-report,
  benchmark-*, perf-measure, visual-*, updates-check.

## Git & worktrees & tools
- Git status/log/diff/show/file-at; worktree merge; external tool
  launch + tools list; command center. Modules: git, worktrees, tools.
  Channels: git-*, worktree-merge, tool-launch, tools, command-center.

## Data layer
- SQLite (db.js): projects, sessions, messages, settings, checkpoints
  metadata, memory, notifications, runs. Data dir openable via
  open-data-dir.
