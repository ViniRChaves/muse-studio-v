# Roadmap — Muse Studio V

This roadmap records direction, not promises. Items move only when they are
implemented and verified; nothing here is a release date or a feature
commitment. Verified status lives in `docs/SHOWCASE_PRODUCT_INVENTORY.md` and
in the release notes.

## Now — launch consolidation (6.1.x)

- Publish the prepared CI workflows (`.github/workflows/ci.yml` and
  `secret-scan.yml`, validated locally) once the repository token carries the
  `workflow` scope GitHub requires for workflow files.
- Keep the public website (GitHub Pages, EN + PT-BR, with the case study) and
  the repository presentation in sync with verified product status.

## Next — hardening and reach

- Simplify the first-run pairing flow for the local Muse bridge.
- Widen interface language coverage: long help texts and dynamic reports that
  still render in PT-BR under EN/ES settings.
- Run the multi-hour memory-leak soak test that the FOUNDATION phase declared
  as not performed.
- Evaluate macOS and Linux builds. Distribution today is Windows-first and
  only the Windows build is verified; no other platform will be announced
  before it is built and tested.

## Exploring — no commitment

- Deeper Quality Lab reporting inside the workspace.
- Additional bridge diagnostics for pairing and session recovery.
- Community-requested themes and layout options.

## Principles that do not change

- No simulated functionality: every control acts on the real system or does
  not ship.
- No claim without evidence: features are described by what was measured, and
  limits are written next to the features they limit.
- The Muse integration stays within the Muse Gadget SDK terms: personal use,
  the user's own account, no token distribution, no implied endorsement.
