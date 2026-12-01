# MEMORY AND PERFORMANCE REPORT — Muse Studio V 6.2.1

## Method

Windows, isolated QA profiles, process-tree accounting: every
figure is the sum of WorkingSet64 over the instance's own
process tree (main PID + descendants). Working set counts shared
pages once per process, so absolute values overstate unique
memory; the method is identical across all measurements, which
makes cycle-to-cycle and before/after comparisons valid. The
tree is identified by the spawned main PID — never by process
name — so the user's real applications are never counted or
touched.

## Baseline (Cycle 1, version 6.2.0, pre-fix)

- Fresh instance: 5 processes / 555.3 MB.
- Project + terminals: 9 processes / 663.9 MB.
- Close attempt with a PTY open: shutdown HUNG; 5 processes /
  ~440 MB remained indefinitely (BUG-011).

## Open/close battery — 20 cycles (DEEP RELIABILITY sec.6)

Per cycle: launch (isolated profile) -> open fixture project ->
open file in Monaco -> edit -> save (verified on disk) -> open
3 PTY terminals -> run command (output verified) -> Context
Engine index -> create checkpoint -> close terminals -> quit
via the app's own quit path -> verify residuals.

Results (corrected run, 20/20):
- Errors: 0. Graceful exit: 20/20 (quit detected in ~1.0 s,
  the polling granularity). Residual processes after quit: 0
  in every cycle.
- Process counts: constant 5 at idle, 13 while working
  (5 Electron + 3 PTY shells + 3 conhost + helpers).
- Idle RAM: cycle 1 = 513.8 MB (first-run effects), settling to
  397-448 MB; cycle 20 = 441.4 MB — NO growth trend across
  cycles (last cycle below the first).
- Working RAM: 680.3-830.6 MB, mean 741.9 MB; cycle 20 =
  735.6 MB — no upward drift.
- An earlier identical run whose harness had a scripting defect
  (a missing brace made the terminal-close step throw, so those
  cycles ended via process kill) produced the same memory and
  residual figures; it is superseded by the corrected run above
  and is mentioned only for honesty of the record.

## Prolonged stability (30-minute soak)

Single session: fixture project, Monaco file open, one PTY
terminal, sampled every 2 minutes for 30 minutes.
Results are appended below when the run completes.

## Prolonged stability test (soak) - RESULTS (2026-12-01)

30 minutes, isolated profile (soak1), fixture project open with a
Monaco file and 1 PTY terminal, sampled every 2 minutes (working
set summed over the instance's own process tree; shared pages
counted per process, so absolutes are overstated and only the
trend is interpreted).

| Sample | Minute | Processes | Working set (MB) |
|---|---|---|---|
| 1 | 2 | 9 | 641.2 |
| 2 | 4 | 9 | 589.8 |
| 3 | 6 | 9 | 587.5 |
| 4 | 8 | 9 | 589.4 |
| 5 | 10 | 9 | 513.7 |
| 6 | 12 | 9 | 304.4 |
| 7 | 14 | 9 | 305.8 |
| 8 | 16 | 9 | 329.9 |
| 9 | 18 | 9 | 322.1 |
| 10 | 20 | 9 | 266.4 |
| 11 | 22 | 9 | 255.5 |
| 12 | 24 | 9 | 249.4 |
| 13 | 26 | 9 | 251.0 |
| 14 | 28 | 9 | 248.9 |
| 15 | 30 | 9 | 251.0 |

Result: process count constant at 9 for the whole run; working
set DECLINED from 641.2 MB (first sample, still carrying
startup effects) to a stable ~250 MB plateau - no growth trend
and no leak signature. The app then exited on command with
**0 residual processes**. One sampling stall occurred mid-run
when a snapshot helper child hung; it was terminated and
sampling resumed - the app under test was unaffected.


## Optimisations applied (measured, DEEP RELIABILITY sec.10)

- Monaco text models are disposed on tab close, project switch
  and goHome (BUG-013): model count returns to baseline after
  every switch (3 -> 1 -> 3 in the measured cycle) instead of
  growing monotonically with every project ever opened.
- The sprite-sheet animation interval no longer outlives its
  view (BUG-014).
- No security mechanism was disabled and no feature was removed
  to obtain these numbers. Startup and idle CPU were observed
  unremarkable during the battery (no sustained CPU between
  operations); no further optimisation was justified by the
  measurements.
