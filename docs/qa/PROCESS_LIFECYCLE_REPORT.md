# PROCESS LIFECYCLE REPORT — Muse Studio V 6.2.1 (POLISH & RELIABILITY)

Scope: every process, session, watcher, timer, connection and
in-memory resource the application creates; who owns it; who
tears it down; and the evidence that teardown works. Method:
source audit of main.js, core/* and renderer/app.js, plus
controlled process-tree measurements on Windows (isolated QA
profile, genuine window-X close on the verified main PID).

## 1. Resource inventory (owner -> teardown)

| Resource | Created by | Owner | Teardown |
|---|---|---|---|
| Electron main process | app start | app | before-quit teardown, then will-quit backstop (BUG-011 fix) |
| Renderer / GPU / network utility processes | Electron | main process | die with the main process once it can exit (blocked before the BUG-011 fix when a PTY was open) |
| PTY sessions (ConPTY shells: powershell/cmd + conhost) | core/term.js ptyOpen | main process session registry | ptyClose (UI), ptyCloseAll at before-quit; on Windows the session's OWN shell tree is terminated by its spawn PID (taskkill /T /F) because node-pty kill() alone does not reap the ConPTY shell during shutdown |
| Line terminal sessions | core/term.js | main process registry | termClose (UI), closeAll at before-quit |
| Dev server child process | core/dev-server (project feature) | main process | killed at before-quit; goHome REPORTS it as still running by design (projectCloseChecks) and it is listed in the close-project dialog text |
| Project file watcher (fs.watch, recursive) | main.js startWatcher via studio:watch | main process | stopWatcher on next watch() call and on window 'closed'; exactly one watcher exists at any time |
| SQLite database | core/db.js | main process | closed in will-quit backstop |
| Monaco editor + text models | renderer initMonaco / showTabInEditor | renderer | models disposed on tab close, and ALL disposed on project switch / goHome (BUG-013 fix); editor instance is app-lifetime |
| Split-view model | renderer split handler | renderer | separate t.splitModel slot (BUG-013 fix); disposed with its tab |
| xterm instances + PTY views | renderer mountPtyView | renderer | term.dispose() + host removal on tab close and on mount failure (BUG-009 fix) |
| Bridge watcher (Node, systemd --user muse-bridge.service) | external service / app boot-watcher | NOT the IDE process | INTENTIONALLY PERSISTENT: it is the user's Muse bridge service, shared by design; the IDE never owned it and must not kill it. It holds no IDE state; tasks are files in the bridge dir |
| Task-center refresh interval (12 s) | renderer openTaskCenter | renderer | cleared and re-created on each open; callback self-guards when the panel is hidden |
| Notification bell interval (30 s) | renderer | renderer | app-lifetime by design (single instance) |
| Sprite animation interval | Game Studio showAsset | renderer | module-level spriteTimer; cleared on every showAsset and on toggle (BUG-014 fix) |
| Autosave / unsaved-draft timers | renderer scheduleAutosave | renderer | clearTimeout before every re-schedule |
| Chat polling | renderer pollTask | renderer | per-task; stops at terminal states (done/uncertain/error) |
| fs:changed debounce timer (250 ms) | main.js watcher | main process | clearTimeout before re-schedule |

## 2. Shutdown flow (after the BUG-011 fix)

1. before-quit fires while the event loop is alive:
   ptyCloseAll() (incl. owned shell-tree termination on Windows),
   line-terminal closeAll(), dev-server kill.
2. Window closes; window-all-closed fires.
3. will-quit backstop repeats the teardown idempotently and
   closes the SQLite database.
4. Main process exits; renderer/GPU/network children exit with it.

Shutdown paths exercised: window X button (CloseMainWindow on
the verified main PID), studio:app-quit IPC. Both hung before
the fix with a PTY open; both exit cleanly after it.

## 3. Measured evidence (Windows, isolated profile)

Baseline (Cycle 1, pre-fix):
- Fresh instance: 5 processes / 555.3 MB.
- Project + terminals: 9 processes / 663.9 MB.
- After close attempt with a PTY open: main process HUNG;
  5 processes / ~440 MB remained indefinitely (A/B/C isolation
  proved the open PTY session was the cause; line terminals and
  the no-project case exited cleanly).

Post-fix retest of the failing scenario:
- 9 processes / 617.5 MB with PTY open -> window X -> 0 / 0.
- Manual PTY tab close reaps the powershell+conhost chain
  (632.9 MB -> 550.6 MB in the measured session).
- Monaco model counts across project lifecycle (BUG-013):
  3 models with two files open -> goHome -> 1 (only the split
  editor's built-in default) -> reopen -> 3 -> re-open -> 3
  (no growth).

The 20-cycle open/close battery and the prolonged stability run
are executed against the packaged 6.2.1 build and reported in
MEMORY_AND_PERFORMANCE_REPORT.md.

## 4. Leak audit summary (DEEP RELIABILITY sec.5)

Checked and found bounded/owned: chat history (paginated, 100
default / 500 max, cursor by id), local event log (capped 120),
all DB list queries (LIMIT), closed-tab stack (capped 12),
pixel-art undo history (capped 60), file watcher (single),
notification/task-center intervals (single instances).

Found and fixed: BUG-011 (shutdown hang / orphan PTY chain),
BUG-009 (orphan PTY session on mount failure), BUG-013 (Monaco
models retained across project switches; split-view aliasing),
BUG-014 (sprite animation interval outliving its view).
