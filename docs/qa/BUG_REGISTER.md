# BUG REGISTER — POLISH & RELIABILITY (living document)

Severity: P0 critical / P1 high / P2 medium / P3 low. Status flow:
OPEN -> FIXED -> RETESTED. Evidence is real (CDP runs on the installed
6.2.0 with an isolated profile, deployed-bridge logs, source reads).

## BUG-001 — Bridge: stream failure declared as plain error; no late-reply recovery; raw SDK text shown to the user
- Module: Bridge v3 (watcher + SDK wait) / renderer chat. Platform: all.
- Severity: **P1** (reported by the user from real use).
- Expected: a reply-stream failure after delivery should enter a
  recovery/uncertain state, attempt late-reply recovery, and show a
  comprehensible message; the technical error stays in logs.
- Observed (2026-12-01, deployed events.jsonl): task sent 19:26:49Z,
  task_error 19:31:53Z with the raw text "Sent to your Muse, but got
  no answer: the reply stream failed (ConnectionError)"; the Muse
  reply actually completed in the chat at ~19:33Z. The watcher wrote
  ok:false immediately; no recovery attempt; renderer printed
  "[Erro da ponte] " + raw SDK text (app.js:507, main.js:328).
- Root cause (confirmed in SDK source + incident task file,
  2026-12-01): the task carried timeoutSec=600 (the maximum), so the
  ~304 s failure was NOT the task budget and NOT the watcher's
  watchdog (600 s + 30 s grace). The SDK's send_and_wait
  (service.py) opens a live NDJSON subscription (POST /chat/subscribe
  via link_client.subscribe_chat) before sending and follows the
  turn; when that subscription stream raises, it reports
  _stream_problem() = "the reply stream failed (ConnectionError)"
  (service.py:705), printed by cli.py:179 as "Sent to your Muse, but
  got no answer: ...". The stream died at 304 s — a ~5-minute cut of
  the long-lived subscription on the transport/service side, outside
  the watcher's control. The Muse turn kept running and its reply
  was produced ~90 s later.
- Recovery feasibility (requirement: late-reply recovery): the
  official subscription is live-only (no history/replay parameter),
  but re-subscribing promptly after a failure receives events
  produced afterwards — in this incident the reply came 90 s after
  the failure, inside any reasonable recovery window. Plan: watcher
  enters "recovering" on stream-class failures and listens on the
  same session for the turn's reply for a bounded grace period;
  NEVER resends the message. To be validated with throwaway sessions.
- Local defects: (1) no post-failure recovery/re-subscribe or grace
  re-check; (2) no "delivery uncertain" state for this class;
  (3) raw technical text surfaced as the user message.
- Fix: Bridge Resilience work (see BRIDGE_RELIABILITY_REPORT.md).
  Status: OPEN.

## BUG-002 — Restore confirmation does not state that post-checkpoint files are removed
- Module: Time Machine / Review Center UI. Severity: **P3** (UX clarity;
  data is NOT lost — see evidence).
- Observed: restoring a checkpoint removes files created after it
  (verified: hello.txt removed). Mitigations verified in code and at
  runtime: a mandatory safety checkpoint (label
  "antes-de-restaurar-<id>", containing the removed file) is created
  before any change and the restore aborts if it fails; integrity is
  verified (format 2) before restoring; the UI modal mentions the
  safety checkpoint. Remaining gap: the modal does not explicitly say
  files created after the checkpoint will be removed (recoverable via
  the safety checkpoint). Status: OPEN (copy fix).

## BUG-003 — Project creation silently sanitizes invalid names
- Module: Projects/templates. Severity: **P3**.
- Observed: name "bad/name*?" created project "bad-name--" without any
  notice at API level. Safe (no traversal), but the user should be
  told the name was adjusted (verify UI path in matrix pass).
  Status: OPEN.

## Verified PASS (Cycle 1, first block — evidence in QA session logs)
- Setup Wizard appears on a fresh isolated profile; language selection
  PT/EN/ES present; Skip works and lands on Home; Next advances.
- Project creation from templates: 10 templates listed (vazio,
  site-html, node-api, node-cli, python, electron, jogo-html5, godot,
  lib-js, automacao); godot template produces project.godot, main.gd,
  main.tscn, README.md.
- Duplicate project folder name rejected with a clear message.
- Write/read round-trip inside a registered project (content + hash
  metadata returned).
- Guardian: writes/reads outside registered project roots rejected;
  "../" escape rejected ("Caminho fora da pasta do projeto").
- Time Machine: create + restore verified at content level; safety
  checkpoint verified present after restore (2 files incl. the
  post-checkpoint file).
- Bridge status API: alive/idle with fresh heartbeat (deployed v3).
- Static wiring: 178 interactive elements in index.html, all 178
  referenced in app.js (no orphan controls at id level).

## BUG-004 — Shipped 6.2.0 package is missing renderer/vendor: Monaco editor and xterm terminal UI cannot load
- Module: Packaging (electron-builder) / Editor / Terminal. Platform:
  all (release built by electron-builder in CI). Severity: **P1**.
- Evidence (installed 6.2.0, isolated profile, CDP): opening a file
  shows an empty editor pane; window.__monaco and window.__ed are
  undefined; the AMD `require` is undefined because
  renderer/vendor/monaco/vs/loader.js does not exist in the package.
  On-disk comparison: "Muse Studio V" (6.2.0)
  resources/app/renderer/ contains NO vendor/ directory, while the
  older "Muse Studio Nexus" (6.1.0, build-dist.js route) install HAS
  vendor/. Source tree has renderer/vendor/{monaco,xterm} (13 MB).
  electron-builder.yml lists renderer/** in files, yet the CI-built
  output dropped vendor/** — mechanism to be pinned down in Cycle 2
  and fixed with an explicit inclusion + a build-output assertion
  (packaged tree must contain monaco loader + xterm assets) as a
  permanent release gate.
- Impact: the code editor (headline feature) is unusable in the
  public 6.2.0 build; the PTY terminal panel loses its xterm
  frontend (line terminal API unaffected). No data loss: the
  fallback textarea IS populated with file content by
  showTabInEditor, so a save in this state preserves content —
  but see BUG-005: the fallback is never made visible.
- Why it escaped: the 48-file suite tests core modules in Node and
  never inspects packaged contents; PUBLIC READY install validation
  exercised Doctor/projects/bridge but did not open a file in the
  editor. Recorded as a process failure of the previous mission.
  Status: OPEN.

## BUG-005 — Monaco load failure leaves a blank editor pane; the plain-editor fallback never activates on the catch path
- Module: Renderer editor bootstrap (app.js:297-316). Severity: **P2**
  (would be the safety net for BUG-004-class failures).
- Evidence: monacoState === 'failed' (synchronous throw: `require`
  undefined), #monaco empty, #editor textarea still hidden, #sb-msg
  empty. Cause: the fallback swap lives in a 7 s timer that only
  runs when state is still 'loading'; the catch path sets 'failed'
  immediately, so the swap is skipped forever. Fix: run the same
  fallback activation from the catch path (and whenever state
  becomes 'failed'), showing the populated textarea + status
  message. Status: OPEN.

## BUG-004 addendum — full packaging sweep + public warning (2026-12-01)
- Sweep (source tree vs installed package, recursive): the ONLY
  user-facing omission is renderer/vendor/ (116 files: Monaco +
  xterm; source renderer has 122 files, package has 6). Verified
  PRESENT and identical: core/ (41 modules), skills/ (16), assets/,
  main.js, preload.js; node_modules carries the native deps
  (better-sqlite3, @lydell/node-pty) and the DB demonstrably works
  at runtime. Source-only extras (tools/, package-lock.json) are
  build-time, not runtime omissions.
- Reclassified **P0 for release purposes** per the user's Release
  Integrity Gate addendum (2026-12-01): a public IDE build whose
  code editor cannot load is not fit for distribution.
- Public warning published 2026-12-01: (1) GitHub v6.2.0 release
  notes now open with a KNOWN ISSUE notice (EN+PT) naming the
  defect, the unaffected areas, the absence of data-loss risk and
  the 6.2.1 fix; (2) the website Download Center (EN + PT) shows
  the same warning (gh-pages commit 4d7bdac6ab). The warning is
  removed only when 6.2.1 is published AND verified. New promotion
  of the 6.2.0 downloads is suspended until then.

## BUG-004 — ROOT CAUSE PROVEN (2026-12-01)
- The release pipeline builds from a FRESH GitHub checkout. The git
  tree at tag v6.2.0 (and origin/main) contains **0 files** under
  src/renderer/vendor — while the device's local HEAD tracks 113
  (Monaco) and the working tree holds 116 (Monaco + 3 xterm files
  that are untracked even locally).
- Mechanism: `.gitignore` line 15 contains `src/renderer/vendor/`,
  added in commit 762e441 (FOUNDATION privacy audit, "gitignore
  reforcado"). The vendor tree therefore never reached the remote
  repository; electron-builder in CI faithfully packaged the
  renderer it was given — without vendor. Local builds and the
  whole test suite run from the working tree, where the files
  exist, so every local validation passed. False confidence at
  every step; the builder was never at fault.
- Cross-platform confirmation on the actual public artifacts:
  Linux tar.gz (0 vendor entries) and Windows Portable ZIP
  (0/372 entries, no monaco loader) — same omission as the
  installed Windows Setup. All formats share the file-collection
  step, so all are affected; each 6.2.1 artifact will still be
  inspected individually before publication.
- Local repro with the SAME electron-builder config produces the
  complete tree (122 renderer files) — config is not the cause.
- Fix (Cycle 2): remove the .gitignore rule, commit the full
  vendor tree (116 files) to the repository, and add the Release
  Integrity Gate so a packaged tree missing required assets
  blocks publication automatically.

## BUG-006 — Chat does not render Markdown tables
- Module: Chat / core/markdown.js. Severity: **P3** (UX fidelity).
- The safe minimal renderer supports code blocks, inline code, bold,
  italic, headings 1-4, bullet lists, blockquotes and http(s) links.
  Tables (pipe syntax) fall through to plain paragraphs, so the
  frequent tabular answers from Claude render as raw pipe text.
  Ordered lists are also unsupported. Security is NOT the issue:
  the renderer escapes all HTML first and only emits its own tags
  (links restricted to http(s), rel=noopener) — XSS-safe by
  construction, verified by source read. Status: OPEN.

## BUG-008 — Sent message resurrects as a draft; send error loses the composer text
- Module: Chat composer / drafts (app.js sendChat + draft keys).
  Severity: **P3** (duplication risk; text-loss annoyance).
- Evidence (UI send, isolated profile, 2026-12-01): typed text is
  saved as draft:<pid>:<sid> (debounce 400 ms, verified). After a
  SUCCESSFUL send, the draft key still holds the sent text; after
  switching projects and back, restoreDraft() refills the composer
  with the already-sent message — one careless Enter re-sends it.
  Conversely, sendChat clears the composer BEFORE attempting the
  send, so a failed send leaves the text only in the draft key,
  not restored to the composer. Fix: clear the draft key on
  successful send; on send failure, restore the text into the
  composer (and keep the draft). Status: OPEN.

## Observation closed — chatActive "lag" is NOT a defect
- The earlier [] reading came from an API-level test racing bridge
  pickup (<1 s after an API send). Timed UI test: 400 ms after
  clicking Send, chatActive already reports the task and the chat
  header shows "a trabalhar / 1 tarefa(s) em curso" immediately
  (local S.pending drives the in-chat indicator; the bridge
  registry confirms). Local action vs service confirmation are
  both represented. No bug; recorded to keep the register honest.

## Verified PASS — chat block (Cycle 1)
- Draft persistence across project switching (typed text saved and
  restored verbatim).
- Markdown XSS safety (escape-first renderer, own tags only).
- Send with bridge down is refused with a clear toast (source).
- Long-session history, restart persistence, mid-task project
  switching (previous block).

## BUG-008 — required behaviours (user addendum 2026-12-01)
- Text stays available if the send is not accepted locally.
- The draft is cleared ONLY after the task is durably registered.
- A later stream failure must NOT resurrect the message as a draft.
- Text typed during a previous send must not be erased.
- Drafts never mix across projects/sessions.
- IDE restart must not resurrect already-sent messages.
- Repeated Send clicks must not duplicate (the bridge fingerprint
  dedup is a second line of defence, not the primary one).
- A task in an unknown remote state is never auto-resent.
- One regression test per scenario is required in Cycle 2.

## DECISION — vendor strategy (Cycle 2, per user addendum 2026-12-01)
- Provenance audit of the current vendored copies: layout matches
  the monaco-editor npm package's min/vs tree (loader.js, vs/editor,
  vs/basic-languages, vs/language, workerMain.js, codicon.ttf) and
  the xterm UMD bundle (MIT banner, xterm.js authors). BUT: no
  recoverable version string in either bundle and NO license file
  ships with the vendored Monaco copy — provenance and integrity
  are unverifiable as-is.
- DECISION: generate renderer/vendor/ at build time from pinned
  npm dependencies (monaco-editor, @xterm/xterm, @xterm/addon-fit)
  recorded in the lockfile, copied to the exact runtime paths the
  app already uses, with license files included. Rationale: a clean
  clone + npm ci + build reproduces the full distribution with no
  dependence on files that exist only on one machine; versions and
  integrity become auditable (lockfile + SBOM). Committing 116
  unverifiable binaries would fix the symptom and keep the cause.
- The 116 vs 122 question is closed: they are the same set.
  122 = total renderer files (116 vendor + 6 top-level renderer
  files) in BOTH the source tree and the locally reproduced
  package; 116 = vendor files alone.
- Clean-checkout gate: CI already builds from a fresh checkout;
  Cycle 2 adds (a) a required-assets manifest asserted against the
  packaged tree, (b) a reference check (every asset path referenced
  by index.html must exist in the package), (c) the packaged-app
  functional gate. A dev-tree-only validation no longer counts.

## BUG-009 — PTY open failure orphans the backend session and leaves a dead terminal tab
- Module: Terminal PTY (renderer mountPtyView / newPtyTerm).
  Severity: **P2** (raised by the user 2026-12-01 and widened into
  a full process/resource lifecycle audit: every process, listener,
  timer, watcher, connection and SQLite session the app starts
  must be torn down on terminal close, project close/switch,
  bridge restart, window close, IDE exit and init exceptions;
  20 open/close cycles in an isolated profile with residual-
  process and memory-growth checks are required evidence).
- Evidence (installed 6.2.0, isolated profile): Terminal and
  FitAddon globals are undefined (vendor missing). Clicking the
  PTY button: backend availability check passes, the main process
  OPENS a real PTY session (renderer state: term t2, kind 'pty',
  sid 'pty-1-mx526tn4'), then mountPtyView throws ReferenceError
  at `new Terminal(...)`. Result: the PTY session stays alive in
  the main process with no view attached (orphan), a dead PTY tab
  remains in the terminal list, an empty .pty-host div is left in
  the DOM, and the only feedback is a transient toast carrying a
  raw technical message. Fix (Cycle 2): verify the xterm globals
  BEFORE opening the backend session; on any mount failure, close
  the session, remove the tab/host, and show a persistent, clear
  message with a path to diagnostics. Status: OPEN.

## Failure-experience audit — positive example verified
- Review Center: on checkpoint-load error it replaces its
  "Carregando..." state with a visible "Erro: ..." message
  (app.js:1371) instead of hanging — the pattern other modules
  are being checked against.

## BUG-010 — Layout overflows horizontally at 800x600 (~101 px off-screen)
- Module: Renderer layout (three-pane). Severity: **P3**.
- Evidence (installed app, real window resizes): 1920x1080,
  1366x768 and 1024x640 show no horizontal overflow (scrollWidth
  == innerWidth; chat input 375 px, send button in view). At
  800x600 the page scrollWidth is 885 vs innerWidth 784 — the
  fixed three-pane layout does not compress or collapse below
  ~900 px, pushing ~101 px off-screen with a page-level
  horizontal scroll. Fix (Cycle 2): reduce pane min-widths and/or
  collapse the left panel under a width threshold. Status: FIXED
  (Cycle 2, validated on the dev rig via CDP viewport emulation).
  Fix: fitPanesToViewport() driven by matchMedia('(max-width:
  950px)') clamps panes with max-width only (preferred widths are
  preserved and restored when the window grows) and guarantees a
  300 px center; under 950 px the left pane becomes an overlay
  drawer (body.narrow / narrow-open) opened from the activity bar
  and closed by clicking the center. dragSplitter clamps are
  viewport-aware. Validation (CSS px): 1920/1366/1024 no overflow;
  800x600: scrollWidth == innerWidth == 800, center 355 px, drawer
  opens/closes; 1280 (equivalent to 1920 at 150% DPI) no overflow,
  center 558 px. Note: under CDP emulation an occluded window
  defers media-query change events until it renders; with the
  window in the foreground the narrow mode engages automatically.
  Regression assertions: tests/qa4.js.

## Verified PASS — themes x resolutions (Cycle 1)
- All 5 themes apply live via the theme button (oled, custom,
  dark, light, midnight) with distinct, correct backgrounds
  (oled #000, light #F3F3F3, midnight #12141C, dark/custom
  #181818); no overflow at 1484x881 in any theme.
- Resolutions 1920x1080 / 1366x768 / 1024x640: layout intact,
  no horizontal overflow, chat reachable.

## BUG-011 — App exit leaves resident processes, incl. the orphaned PTY shell chain
- Module: Process/resource lifecycle (whole app). Severity: **P2**
  (part of the lifecycle audit the user ordered 2026-12-01).
- Evidence (isolated profile, measured process trees): fresh
  instance = 5 processes / 555.3 MB. After opening a project,
  opening+closing 3 line terminals (those close CLEANLY — main
  registry returns to the 1 default session) and 1 PTY attempt
  (BUG-009 orphan): 9 processes / 663.9 MB, incl. a powershell
  (72.7 MB) + cmd + 2 conhost belonging to the PTY chain. After
  closing the app via CDP Browser.close: **5 processes / 440.1 MB
  remain resident** — 3 app processes plus the PTY powershell and
  a conhost, parented to a dead tree. The PTY chain is never
  closed, so its shells survive the window close.
- Open questions for Cycle 2/3 verification: whether the app's
  own quit path (window X / quit) reaps everything (CDP close
  may differ); the full 20-cycle open/close test with memory
  deltas; teardown on project close/switch and bridge restart.
  Status: OPEN.

## Verified PASS — lifecycle (partial, Cycle 1)
- Line terminals: explicit open x3 -> close x3 returns the main
  registry to baseline (1 default session); their OS processes
  exit with them.

## Cycle 2 fixes — 2026-12-01 (evening)

### BUG-004 — FIXED (pending release validation)
- Vendor is now GENERATED at install/build time from pinned npm
  dependencies: monaco-editor 0.58.0, @xterm/xterm 6.0.0,
  @xterm/addon-fit 0.11.0 (exact versions in package.json,
  lockfile-pinned). `src/tools/gen-vendor.js` runs on postinstall
  (npm ci in every CI/release job) and on demand; it copies the
  packages' min/lib builds + LICENSE files into renderer/vendor/
  and FAILS the install if any required file is missing.
  renderer/vendor/ stays git-ignored — now correctly, as a build
  artifact. No hand-copied binaries of unknown provenance remain
  part of the process.
- Functional validation on Windows (dev rig: stock Electron
  45.5.0 + source tree, isolated profile): Monaco initialises
  (__monaco/__ed objects), renders (.monaco-editor DOM + view
  lines), edits and saves byte-exact content to disk; xterm
  globals present (Terminal function, FitAddon object), PTY view
  renders (.xterm DOM). Clean-checkout validation: local clone +
  npm ci (this file's commit) and the 3-OS release CI.

### BUG-009 — FIXED (pending release validation)
- Renderer: newPtyTerm now verifies the xterm frontend
  (window.Terminal / window.FitAddon) BEFORE opening any backend
  session; if the frontend is missing it shows a persistent modal
  and creates nothing. mountPtyView removes its host element if
  the Terminal constructor throws. The catch path now closes a
  created backend session, disposes the view, removes the tab and
  explains the failure in a modal — no orphan session, tab or
  host can survive a mount failure.

### BUG-011 — ROOT CAUSE PROVEN + FIXED (pending release validation)
- Controlled A/B/C on the genuine window-X path (CloseMainWindow
  on the verified main PID, isolated profile): (A) no project ->
  clean exit, 0 processes; (C) project + line terminal -> clean
  exit, 0 processes; (B) project + PTY session -> main process
  HANGS indefinitely (5 processes / ~340 MB remain: main, GPU,
  network, the PTY powershell and its conhost). studio:app-quit
  hangs the same way with a PTY open. So BUG-011 occurs on the
  NORMAL UI close, not only via CDP — high priority confirmed.
- Instrumentation proved window-all-closed and will-quit both
  fire and the session registry is emptied (ptyBefore=1 ->
  ptyAfter=0), yet the shell survives: node-pty's kill() during
  shutdown does not terminate the ConPTY shell, and the live
  pseudoconsole keeps the main process from exiting.
- Fix: (1) teardown moved to before-quit (event loop alive:
  ptyCloseAll + closeAll + dev-server kill) with will-quit kept
  as backstop (DB close there); (2) ptyClose on Windows now also
  terminates the session's OWN shell process tree by the PID
  returned from our spawn (taskkill /T /F) — only processes this
  instance provably owns. Retest of scenario B after the fix:
  9 processes / 617.5 MB with PTY open -> window X -> 0 / 0.
- Regression: tests/qa1.js (25 assertions) joins the suite
  (49 files, all green).

### BUG-005 — FIXED (validated 2026-12-01)
- activateEmergencyEditor(reason) is now called from EVERY Monaco
  failure path: the synchronous catch, the AMD require error
  callback (new) and the 7 s loading timeout. It shows the simple
  editor with the active tab's content, sets the status-bar
  message, logs the technical reason to the console and reveals a
  persistent error bar (#ed-error) explaining the situation, with
  a working 'Tentar Monaco novamente' retry. The stale
  MonacoEnvironment worker URL (vs/base/worker/workerMain.js —
  that file does not exist in monaco-editor 0.58, whose workers
  live under vs/assets/) was removed; the bundle resolves its own
  workers with main-thread fallback.
- Validation (dev rig): (1) vendor removed entirely (the shipped
  6.2.0 scenario): error bar + simple editor visible with the
  file's real content; edit + save round-trips byte-exact to
  disk. (2) healthy build: forced failure -> emergency editor
  shows current content; retry restores Monaco ('ready') with
  the same content — no loss in either transition.
- Regression assertions added to tests/qa1.js.

### BUG-001 — FIXED (validated 2026-12-01)
- Late-reply recovery implemented in the watcher + bridge/recover.py
  (official local subscribe interface, listen-only, 180 s window,
  max 3 re-subscriptions, never resends). Stream failures now end
  either as recovered replies or in the honest 'uncertain' state
  with the prescribed professional message; raw SDK text no longer
  reaches the user. Full analysis, race-condition coverage and
  honest limits: docs/qa/BRIDGE_RELIABILITY_REPORT.md.
- Fault injection: tests/qa2.js 10/10 PASS (late reply, silence ->
  uncertain, resubscribe recovery, normal path). Deployed to the
  production bridge 2026-12-01 (watcher.js.bak-621pre kept); a real
  task returned the exact expected reply in ~10 s.

### BUG-008 — FIXED (validated 2026-12-01)
- sendChat rewritten: a re-entry guard blocks duplicate sends
  (button + Enter); the composer is cleared ONLY after chatSend
  resolves (durable task registration) and only if its text still
  equals what was sent (new typing during the send is preserved);
  the stored draft is cleared only when it still equals the sent
  text; on failure the composer keeps the message. Later stream
  failures cannot resurrect it (nothing rewrites the draft).
- Functional validation (dev rig, real bridge): after a real send
  the draft key reads '' and switching projects away and back
  leaves the composer empty — the original resurrection is gone.
  The local-failure path is covered by construction + source
  assertions (the frozen preload API prevents monkeypatching
  chatSend in-page). Regression: tests/qa3.js (23 assertions,
  shared with BUG-006/002/003).

### BUG-006 — FIXED (validated 2026-12-01)
- core/markdown.js now renders tables (header separator detection,
  per-column alignment from the separator, wrapper with horizontal
  scroll, styled in style.css) and ordered lists, with correct
  ul<->ol switching. Security battery in qa3: script/img/onerror
  escaped, javascript:/data: links never become anchors, quotes
  cannot break out of href, HTML inside table cells and code
  blocks is escaped, valid https links still work. The renderer
  remains escape-first by construction; no raw HTML pass-through
  was introduced.

### BUG-002 / BUG-003 — FIXED (2026-12-01)
- All three full-restore confirmation modals (checkpoint list,
  Time Machine, Review Center) now state explicitly that files
  created after the checkpoint will be removed and that the
  mandatory safety checkpoint makes the restore undoable.
- Project creation now reports a sanitized name: templates return
  sanitizedFrom, the IPC passes it through and the UI toast shows
  '"bad/name*?" → "bad-name--"'. Valid names produce no notice.

### BUG-010 — FIXED (validated 2026-12-01)
- Responsive layout: fitPanesToViewport() + narrow drawer mode
  (see the BUG-010 entry above for the full validation matrix).
  Regression assertions: tests/qa4.js.

## BUG-012 — Monaco model URI collision breaks file opening after tab restore / across projects
- Module: Renderer editor (Monaco model management). Severity: **P2**.
- Found during BUG-010 validation on the dev rig (monaco-editor
  0.58): reopening a project whose persisted tabs are restored
  throws "ModelService: Cannot add model because it already
  exists!" — showTabInEditor created models with Uri.file(t.rel)
  (the RELATIVE path), so a model created by the restore flow (or
  left over from another project with the same relative filename,
  e.g. README.md) collides with the tab's own creation attempt.
  Worse, getModel was never consulted, so the same relative name
  in two projects could bind the WRONG model (cross-project
  content contamination risk on save). The split view had the
  same defect with a '.split' suffix.
- Status: FIXED (Cycle 2). modelUriFor() keys models by the
  project's ABSOLUTE path; both creation sites reuse an existing
  model via getModel(uri) before creating one; closeTab already
  disposed models and still does. Validated on the rig: models
  are now file:///c:/.../qa-monaco/nota.txt etc., repeated opens
  of restored tabs no longer throw, content is correct.
  Regression assertions: tests/qa4.js.

## BUG-013 — Monaco text models accumulate across project switches; split view aliases the tab model
- Module: Renderer editor (Monaco model lifecycle). Severity: **P3**
  (leak class, DEEP RELIABILITY sec.5). Found in the Cycle 2 leak
  audit: openProject and goHome replaced S.tabs WITHOUT disposing
  the tabs' Monaco models, so every project switch permanently
  retained the previous project's models (full file contents) in
  the ModelService. Separately, the split view stored its model
  in t.model, aliasing the main editor's model slot.
- Status: FIXED (Cycle 2). disposeAllTabModels() disposes model +
  splitModel for every tab (and hides the split pane) and is
  called by openProject and goHome; the split view now uses a
  dedicated t.splitModel (created/read/disposed as its own);
  closeTab disposes both. Regression assertions: tests/qa5.js.

## BUG-014 — Sprite-sheet animation interval keeps running after leaving the asset view
- Module: Game Studio asset details. Severity: **P3** (leak class).
  The animation setInterval was a closure-local variable: toggling
  play stopped it, but navigating to another asset or view left
  it running forever against a detached canvas, and each new
  asset view could stack another one.
- Status: FIXED (Cycle 2). The timer is module-level
  (spriteTimer) and showAsset clears it before rendering a new
  asset. Regression assertions: tests/qa5.js.

## BUG-015 — Split-view edits were lost on save (saveTab reads the main model)
- Module: Renderer editor (split view). Severity: **P2** (silent
  data loss of an explicit edit). Found in Cycle 3 by code-path
  analysis during an adversarial probe of the split view (the
  first probe attempt targeted the wrong tab and was
  inconclusive; the defect was then proven by reading the save
  path and by validating the corrected scenario after the fix).
  Root cause: the split-save
  handler copied the split model into t.content, but saveTab()
  ignores t.content whenever a main model exists and writes
  t.model.getValue() — the stale main-model text. The defect was
  exposed by the BUG-013 model separation (previously the split
  aliased t.model, which accidentally made saveTab read the
  split text while corrupting the main view's binding).
- Status: FIXED (Cycle 3). Split-save now syncs the main model
  from the split content before saving, so both views converge
  and the disk receives the split edit. Validated on the rig:
  split edit -> save -> file on disk contains the edit.
  Regression assertion: tests/qa5.js.

## BUG-016 - Vendor generation crashed on Windows (postinstall), breaking npm ci and the Windows CI job
- Module: src/tools/gen-vendor.js (BUG-004 fix tooling). Severity: **P1**
  (blocked the Windows CI job and would have blocked the Windows
  release build, which also starts from npm ci).
  Root cause: the source root was computed as
  __dirname.replace(/\/tools$/, '') - a FORWARD-slash pattern.
  On Windows __dirname uses backslashes, so the replace never
  matched, SRC stayed at src/tools, and node_modules was looked
  up at src/tools/node_modules, which does not exist: the
  postinstall crashed with MODULE_NOT_FOUND and npm ci failed.
  Linux and macOS (forward slashes) were unaffected.
- Evidence: GitHub CI runs 46766385896 and 46766986334 - the
  windows-2022 job failed at the "Instalar dependencias
  (lockfile)" step while ubuntu-latest passed both times.
  Reproduced locally with Windows Node v22.14.0 (same
  MODULE_NOT_FOUND), then fixed and re-verified on the same
  Windows Node: gen-vendor OK, 148 files, identical to the
  Linux result. Process lesson, recorded honestly: the earlier
  "validated on Windows" statement for vendor generation had
  in fact exercised the tool under WSL (Linux) Node; the first
  true Windows-Node execution was this reproduction.
- Status: FIXED (Cycle 3, release phase). SRC is now
  path.dirname(__dirname). Full suite green after the fix
  (54 files). CI CONFIRMED on the pushed commit 9f16a254: run 46769968633 SUCCESS (ubuntu-latest, windows-2022, macos-latest all green) + secret-scan success. Tag v6.2.1 created on that commit; release published 2026-12-01 with the gates green in the pipeline (Windows functional gate PASS on the packaged app) and installed and validated on the author's PC (see FINAL_REPORT).

## OBS-001 - Intermittent macOS suite failure (not a 6.2.1 regression)
- GitHub CI run 46766385896: the macos-latest job failed at the
  suite step. The next run (46766986334), on byte-identical
  code (docs-only delta), passed macOS completely. Classified
  as the previously known unidentified intermittent failure
  (see the ci-diag2 investigation; suspects include a 20 ms
  fs-watch timing assertion in n7). It remains under
  observation and is NOT closed; it does not reproduce on
  demand on Linux or Windows.
- RESOLVED 2026-12-01 (post-release, commit 888d2609): identified by
  @001005HS on issue #3 from the failed jobs' logs — all three
  failures were the same F3 assertion ("crash: tarefa marcada
  interrompida, sem reenvio", 13 PASS / 1 FAIL). Root cause
  confirmed in code and by reproduction: bridge-watcher.js writes
  the 'working' status (line 147) BEFORE spawning the detached
  musegadget child (line 150), and the child records its delivery
  only when its Node starts; the test photographed the delivery
  counter right after seeing 'working', and under load the
  (single) delivery record landed after the watcher kill, so the
  no-resend comparison read 1 !== 0 — with zero resends in every
  case. The product behavior was correct; the measurement raced.
  Reproduced locally under CPU load pre-fix: 4 failures in 15
  runs, identical signature. Fix (src/tests/f3.js only): wait
  until the first (and only) delivery is recorded before the
  kill; the final assertion is unchanged and now compares
  exactly 1 === 1 after recovery. Post-fix validation: 15/15
  runs pass under the same load; GitHub CI run 46791862171 green
  on all three OS jobs in two consecutive attempts. The
  ci-diag2 diagnostic branch was deleted after the diagnosis.
