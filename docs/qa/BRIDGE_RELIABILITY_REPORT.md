# BRIDGE RELIABILITY REPORT — Muse Studio V 6.2.1 (POLISH & RELIABILITY)

## The incident (BUG-001)
Real use, 2026-12-01: task `task-mx4z1mq6-2c7cea` (Null Signal session)
was sent at 19:26:49Z; at 19:31:53Z (304 s later) the bridge declared
`Sent to your Muse, but got no answer: the reply stream failed
(ConnectionError)`. The Muse reply actually completed in the chat at
~19:33Z — about 90 seconds AFTER the bridge had given up and shown the
raw technical error to the user.

## Root cause (proven from SDK source + bridge logs)
- The task budget was NOT the cause: the task file carried
  timeoutSec 600 (the maximum) and the watcher watchdog is budget +
  30 s grace. Neither fired.
- `musegadget send-user-msg --wait` asks the musegadget service to
  `send_and_wait`: the service opens a live NDJSON subscription
  (POST /chat/subscribe) BEFORE sending and follows the turn. When
  that long-lived subscription stream raises, the service's
  `_stream_problem()` composes "the reply stream failed
  (ConnectionError)" and the CLI prints it verbatim and exits 3.
- The stream died at 304 s — consistent with a ~5-minute cut of the
  long-lived subscription on the transport/service side, outside the
  watcher's control. The SDK's own constants (REQUEST_TIMEOUT_S=60,
  PING_INTERVAL_S=20) do not impose a 300 s limit; no official
  mechanism was found that guarantees a subscription survives
  indefinitely, and none was circumvented.
- Local defects (ours): (1) the watcher wrote the raw SDK error text
  into the outbox and the renderer printed it verbatim; (2) there
  was no late-reply recovery and no "delivery uncertain" state for
  stream failures; (3) nothing warned the user not to resend.

## Long-duration behaviour (Addendum 1, section 1)
- Task budgets are clamped to 1..600 s by design (app client and
  watcher), so a single task waits at most 10 min + 30 s grace.
  The 304 s failure happened well inside budget: duration alone is
  not the trigger; the subscription cut is.
- Tasks near the budget remain exposed to the same failure class;
  the recovery below covers them identically. No official limit was
  bypassed or raised.

## The fix — late-reply recovery without resending
1. Detection: a CLI exit != 0 with an empty reply and stderr matching
   `reply stream failed|got no answer` is a stream failure, not a
   generic error. The task is NEVER resent.
2. Recovery state: the task enters `recovering` (visible in the app;
   cancel during recovery reports the honest phase `sent`). The
   session stays busy — the bridge runs at most one task per
   session, which is what makes reply association safe.
3. Listener: `bridge/recover.py` re-subscribes to the SAME session
   through the local musegadget service socket — the official local
   interface the CLI itself uses (`{"op": "subscribe_chat", ...}`,
   NDJSON records ready / chat_event / error). It only listens; it
   cannot send. It recognises a complete assistant message
   (message.assistant), a finished delta stream, or a terminal task
   status with accumulated delta text.
4. Bounded: window 180 s (BRIDGE_RECOVERY_MS), at most 3
   re-subscriptions if the subscription itself drops, then it stops.
   No infinite reconnect loop. Separate budgets: task timeout
   (<=600 s), transport timeouts (SDK), recovery window (180 s).
5. Outcomes:
   - Reply arrives -> task completes `done` with `recovered: true`.
   - Window expires -> task ends `uncertain` with the professional
     message: "A conexao com a Muse foi interrompida enquanto
     aguardavamos a resposta. A sua solicitacao pode ter sido
     recebida pela Muse, mas a resposta nao foi recuperada. Evite
     reenviar a tarefa ate confirmar o estado dela no chat da
     Muse." The raw SDK text never reaches the user.
   - Watcher crash during recovery -> the existing post-crash
     recovery marks the task interrupted (no silent resend);
     `recovering` was added to that set.
6. App side: bridge client treats `recovering` as an active/sent
   state and `uncertain` as finished; chat poll passes the flags
   through and stores/renders the uncertain message as guidance,
   not as a bridge error.

## Honest limits
- The official subscription is live-only: there is NO history/replay
  API. A reply that completed entirely inside the gap between the
  stream failure and the re-subscription cannot be recovered; the
  task then ends `uncertain` and the user is told to check the
  Muse chat. (In the incident, the reply came ~90 s after the
  failure — inside the window.)
- Association is session-scoped: one task per session is enforced
  by the watcher, and the window is short. If the user answers in
  the same Muse side-chat from another client during the window,
  a message could in principle be attributed to the waiting task;
  this residual risk is accepted and documented rather than hidden.
- Partial replies: delta text is only accepted as the reply when a
  terminal task status confirms the turn ended; otherwise the
  complete message.assistant record is required.

## Race conditions (Addendum 2, section 5) — coverage
- Reply during the drop/resubscribe gap: covered if the reply is
  still streaming when the listener attaches (live events); a reply
  fully completed inside the gap is the documented limit above.
- Reply immediately before/after reconnect: the listener accepts
  the first complete assistant message on the session; duplicate
  events are harmless (single settle, idempotent finish).
- Partial reply + interruption: delta-only text is not delivered
  unless a terminal status confirms completion.
- Successive reconnects: capped at 3 re-subscriptions + watchdog.
- Several simultaneous tasks: recovery is per-task/per-session;
  sessions stay busy, other sessions proceed in parallel (max 3).
- IDE restart during recovery: the watcher is independent of the
  IDE; the app re-reads outbox/status on return. Watcher restart:
  interrupted, never resent.
- Reply after local timeout: the timeout path is unchanged and
  already honest (message may have been delivered).

## Fault-injection results (tests/qa2.js, real watcher + recover.py,
service faked at the official socket interface)
- A: stream failure -> late reply inside the window -> delivered as
  recovered; CLI invoked exactly once (no resend). PASS
- B: stream failure -> silence -> `uncertain` with the professional
  message; CLI invoked once; cancel reports finished. PASS
- C: subscription drops immediately -> re-subscription -> reply
  recovered. PASS
- D: normal task -> completes normally, no recovery triggered. PASS
Post-crash, dedup, cancel-phase, watchdog and session-rotation
behaviour remains covered by tests/f3.js. Live regression after
deployment (2026-12-01): a real task through the updated production
watcher returned the exact expected reply in ~10 s.
