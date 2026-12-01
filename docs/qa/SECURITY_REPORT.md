# SECURITY REPORT — Muse Studio V 6.2.1 (POLISH & RELIABILITY)

## Secret scanning

- gitleaks over the full history (117 commits at scan time):
  3 findings, all pre-existing PLANTED fake fixtures in test
  files (src/tests/f4.js, src/tests/n4.js and their copy in a
  legacy dist/ tree) used to prove the Export Center's secret
  detection. No real credential has ever been committed; the
  6.2.1 work added none (findings identical before and after).
- GitHub Secret Scanning + Push Protection remain enabled.

## Renderer security (chat Markdown)

The chat renderer is escape-first. The qa3 battery proves:
script tags and event-handler HTML are escaped; javascript:
and data: links never become anchors; quotes cannot break out
of href attributes; HTML inside table cells and code blocks is
escaped; legitimate https links still work. No security
mechanism was weakened to improve rendering (BUG-006 fix).

## Process and data safety boundaries kept

- Shutdown teardown terminates ONLY process trees the instance
  itself spawned (by recorded PID) — never generic kills by
  process name (BUG-011 fix).
- Guardian path checks (unregistered roots, ../ escapes) were
  re-verified in Cycle 1 and are unchanged.
- The bridge recovery helper (bridge/recover.py) is
  listen-only: it subscribes to the session through the
  official local interface and never sends, so a recovery can
  never duplicate a task or inject content.
- Export Center secret blocking re-verified in Cycle 1.

## Distribution honesty

Builds remain unsigned (declared in every public text). The
Release Integrity Gate verifies packaged contents on every
platform before publication; it does not sign or notarize.
