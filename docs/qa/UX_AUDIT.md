# UX AUDIT — Muse Studio V 6.2.1 (POLISH & RELIABILITY)

Method: the Cycle 1 interaction matrix (31 areas exercised in
the real app), the chat audit, resolution/theme passes, and the
Cycle 2/3 fix validations. Only findings with evidence are
listed; taste-only observations were not acted on (feature
freeze).

## Findings and outcomes

1. **Small windows made the app unusable (BUG-010, fixed).**
   At 800x600 the three-pane layout pushed ~101 px off-screen
   with a page-level horizontal scroll; the chat input and send
   button could leave the viewport. Now: panes clamp to the
   viewport (center guaranteed 300 px) and under 950 px the
   left pane becomes an overlay drawer. Verified at 800x600 and
   at DPI-equivalent widths (1280 = 1920 @150%).
2. **Failures were silent or misleading (fixed as a class).**
   - Monaco failure left an empty, silent editor panel
     (BUG-005): now a persistent error bar explains the state,
     the emergency editor shows the file's real content, and a
     retry button restores Monaco.
   - A failed terminal mount left a dead tab (BUG-009): now a
     persistent modal explains and offers recovery; nothing is
     left half-created.
   - The bridge failure showed raw SDK text ("Sent to your
     Muse, but got no answer: the reply stream failed
     (ConnectionError)"): now either the recovered reply or a
     professional message with a concrete next step (BUG-001).
3. **Destructive actions under-communicated (BUG-002, fixed).**
   Full checkpoint restore did not say that files created after
   the checkpoint are removed. All three restore modals now
   state it, and that the automatic safety checkpoint makes
   the restore undoable.
4. **Silent data rewriting (BUG-003, fixed).** Project names
   with invalid characters were sanitized without a word; the
   UI now shows the mapping ("bad/name*?" -> "bad-name--").
5. **Draft behaviour felt like data loss (BUG-008, fixed).**
   A sent chat message could reappear as a draft after a stream
   failure, inviting an accidental duplicate send. The draft
   lifecycle now follows durable registration only.
6. **Chat rendering (BUG-006, fixed).** Markdown tables did
   not render at all and ordered lists were flattened; both
   render now, with horizontal scroll for wide tables.

## Checked and found acceptable (no action)

- Five themes apply live with correct surfaces; settings
  persist across restarts; the Setup Wizard can be skipped to
  Home in all three languages.
- The Export Center blocks secret-bearing exports until the
  user acknowledges — the apparent "hang" in Cycle 1 was the
  native save dialog awaiting a human, which is correct.
- Indicators: the chat activity indicator reacts immediately
  (an early "lag" reading was a test artifact, closed as
  not-a-bug with evidence).
- Keyboard/mouse basics: tab context menus, pinned tabs,
  closed-tab stack (capped), split view, command palette and
  menus were exercised in the matrix without new findings.

## Known remaining frictions (documented, not fixed)

- No syntax highlighting in chat code blocks (renderer stays
  escape-first for security; adding a highlighter is a feature
  decision outside this mission's freeze).
- Native dialogs (open/save) block the invoking flow until the
  user answers; standard Electron behaviour, kept.
