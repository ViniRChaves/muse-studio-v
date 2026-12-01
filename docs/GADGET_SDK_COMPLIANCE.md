# Gadget SDK Compliance — Muse Studio V

Last reviewed: 2026-12-01 (PUBLIC READY §25). This document records how the
project uses the official Muse Gadget SDK and where the honest limits are.
The technical audit behind it is in `docs/FOUNDATION_GADGET_SDK.md`.

## What the integration is

- The Studio talks to the user's own Muse through the **official Muse
  Gadget SDK** (facebookincubator, Apache-2.0): a paired host runs the
  official client (`musegadget`), and the Studio's local watcher delivers
  tasks to it (`musegadget send-user-msg`) and returns replies.
- No cookies, no scraping, no unofficial endpoints, no credential handling:
  the Studio never sees, stores or transmits Muse credentials or tokens.
  Authentication belongs entirely to the official client and the user's own
  paired account.

## Terms posture (from the SDK terms, gadgets.muse.ai/sdk-terms)

- Personal, non-commercial use with your own account is permitted (§1).
- The SDK states it is **not a developer platform** (§5), and Meta may
  suspend use that "enables disabled functionality" (§6). Using the paired
  host as a personal agent backend sits in a grey zone that this project
  does not hide: the integration is labelled **experimental** everywhere.
- Tokens must never be distributed; this project distributes none — every
  user pairs **their own** account on **their own** machine.

## Per-platform status

| Platform | Route | Status |
|---|---|---|
| Windows | Official client inside WSL2, paired as a gadget | Validated end to end on the author's machine |
| Linux | Official client runs natively (`musegadget` CLI exists) | Pairing from the Studio not validated end to end — Experimental |
| macOS | SDK availability for this route not verified by the project | Not tested — the app works fully without the integration |

## Product rules the project follows

1. The application is fully functional without the integration (editor,
   projects, terminal, Git, checkpoints, exports) — see Explore Mode.
2. The UI never invents capabilities the SDK does not expose: no streaming,
   no token counts, no model names are displayed, because the SDK does not
   provide them.
3. Nothing about the integration is presented as an official Meta product
   or endorsement. Muse Studio V is an independent project.
4. If Meta changes the SDK terms or availability, the honest status in
   `docs/PLATFORM_SUPPORT.md` is updated and the integration degrades to
   Explore Mode — the rest of the product is unaffected.

## Re-verification — FINAL GATE (2026-12-01)

The Token Terms were re-read live from gadgets.muse.ai/sdk-terms on
2026-12-01. Posture confirmed:

- **No Token is embedded or distributed.** Section 2 restricts embedding a
  Token in devices shared with others; Muse Studio V embeds nothing — the
  app contains no token, credential or connection. Each user installs the
  official SDK and pairs **their own** account on **their own** machine.
- **No account sharing, no circumvention**, nothing that enables
  functionality Meta disabled; the integration is optional and the app is
  fully functional without it (Explore Mode).
- The project is independent and non-commercial; nothing in the app, repo
  or website suggests Meta endorsement (explicit disclaimers in all three).
- **Residual question, stated openly:** the terms call the SDK "not a
  developer platform". Distributing our own code (MIT) is separate from
  authorisation to use the integration; we therefore ask the Gadget SDK
  team for guidance directly in the official community post that presents
  the project, rather than assuming an answer.
