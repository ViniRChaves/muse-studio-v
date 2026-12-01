# Case Study — Muse Studio V

**Building a workspace for the agentic era**

> I'm Vinícius, a builder from Brazil. I created Muse Studio V to explore a question: what happens when the workspace stops being just an editor and becomes an environment where a developer and an AI agent can build together — with memory, control and a real history of everything that was done? This project was developed in collaboration with Muse AI and is an independent experiment in the future of agentic development.

Also published on the website: [Case Study](https://vinirchaves.github.io/muse-studio-v/case-study/) · [Versão em português](CASE_STUDY.pt-BR.md)

## Origin — Where it started

Muse Studio V began as a question about a daily frustration. Working with an AI agent meant living between two worlds: a chat window that understood intentions but couldn't see the project, and an editor that saw every file but remembered nothing. Moving context between them — by hand, all day — was the real job hiding inside the job.

The project grew in public, version by version: an editor core first, then project memory, then the agent connection, then the control systems. The current release, 6.1.0 (FOUNDATION), is the consolidation of that path — the moment the experiment stopped being a collection of features and became a governed workspace.

## Problem & hypothesis — The agent is not the hard part

**The problem.** Agents can already write plausible code. What they lack in most setups is a place: shared files, shared memory, explicit permissions, and a trustworthy history of their actions. Without a place, every session starts from zero and every change is an act of faith.

**The hypothesis.** If the workspace itself provides memory, permissions and history — if the agent works inside the same governed environment as the developer — then collaboration stops being a sequence of pasted prompts and becomes a continuous, auditable practice. Muse Studio V is that hypothesis, built.

## Process — How it was built

The product was built the way it proposes to work: a human setting direction, constraints and acceptance criteria, and an AI agent — Muse, through the author's own account — implementing, testing and documenting inside the workspace itself. Milestones were delivered as working, installed builds, each with a counted test suite: the editor generation closed at 403 passing tests; the FOUNDATION consolidation closed at **570 passing tests**, zero failures, across 44 test files.

Two rules governed the whole process. First: **no simulated functionality** — every button does what it says, against the real system, or it doesn't ship. Second: **no claim without evidence** — features are described by what was measured, and limits are written down next to the features they limit.

The FOUNDATION phase hardened the base: the runtime moved from an end-of-life Electron 33 to Electron 45.5.0; permissions were rebuilt as Guardian 2.0; checkpoints became Time Machine 2.0; the Muse bridge was rewritten as version 3 with crash recovery; the terminal became a real PTY; and the interface gained English and Spanish alongside PT-BR — without translating a single persisted identifier.

## Architecture — Local files, official SDK, your account

```
You
 ↕
Muse Studio V  (editor · memory · Guardian · Time Machine)
 ↕  local files, on your machine only
Local bridge  (a small watcher process in a folder you control)
 ↕
Official Muse Gadget SDK
 ↕
Your own Muse account
```

The integration deliberately avoids every shortcut: no unofficial APIs, no browser-cookie extraction, no automation of the Muse web interface, no embedded tokens, no local model inference. The bridge is a folder of inspectable files. The application stores projects and conversations in a local database inside the user's profile. This architecture is slower to build than the shortcuts — and it is the entire point: the connection is legitimate, inspectable and revocable.

The terms of the Muse Gadget SDK are respected as written: the SDK is used personally, with the user's own account; it is not presented as a developer platform; nothing in the product implies that Meta built or endorses it; and no token is ever distributed. The project states plainly that the integration is experimental — because the SDK itself says it is not a supported product.

## Security decisions

### Guardian: permissions with an honest scope

Every operation the interface can perform on the system passes through one choke point, where a capability map decides what each action requires — read, write, delete, execute, reach outside the project — and the active profile decides what is allowed. Sensitive operations and every denial are written to an append-only audit log.

Just as important is what Guardian does **not** claim: it is not a sandbox, it does not isolate the operating system, and it does not govern what the user or other programs do outside the application — including Muse's own direct device connection, which belongs to the user's account and pairing. Security writing that overclaims is a vulnerability of its own kind; the documentation says exactly what the mechanism does.

### Time Machine: history you can verify

Checkpoints store file contents addressed by their SHA-256 hash, so identical content is stored once and any corruption is detectable. A restore never writes blindly: the manifest is validated, files are staged and verified, a safety checkpoint is taken first, and the operation is journaled. Credential files are excluded from checkpoints by policy, and the manifest records what was skipped. The declared limit, in writing: restore is staged and journaled, not globally atomic.

### Exports that scan themselves

Before a project leaves the machine as a ZIP, a scan looks for secrets. Findings are reported as masked metadata — kind, file, line, a four-character prefix — never the value. If anything is found, the export stops and waits for an explicit decision. A privacy audit of the public repository, run with Gitleaks over the full history, found no real credential ever published; the audit's report is in the repository.

## Creative wing — Why a Game Studio lives in a code workspace

Because the same person who writes services in the morning prototypes a game at night — and because an agent that can see your sprites can help with your game, not just your spreadsheets. The Game Studio includes a pixel art editor with layers, palettes and animation frames, spritesheet export and game project templates. It is also a standing reminder of the project's thesis: the workspace should adapt to the work, not the other way around.

![The Pixel Art Editor, mid-sprite](https://vinirchaves.github.io/muse-studio-v/assets/shots/pixel-art-editor.jpg)

![Quality Lab — the project's own tests, one click away](https://vinirchaves.github.io/muse-studio-v/assets/shots/quality-lab.jpg)

## Validation — What was actually verified

- **570 automated tests, 0 failures** (Linux, 44 files), re-run fresh at the start of this launch.
- **Twenty end-to-end flows exercised for real** against the installed 6.1.0 build — projects, editor, chat, agent file creation, terminal, Time Machine, export, Game Studio — plus two negative scenarios: a path-escape attempt refused, and an export with a planted secret blocked.
- **A real Muse reply** produced through the installed application and the local bridge, verified in the session history.
- **Rollback rehearsed for real:** 6.1.0 → 6.0.0 → 6.1.0, with projects and conversation history intact.
- **Every theme and accent combination** measured for WCAG AA text contrast (worst case 4.67:1).
- **Startup measured** on the author's machine: ~0.4 s warm, against an 862 ms pre-FOUNDATION baseline.

## Limitations — Written down, on purpose

- The Muse integration depends on the Muse Gadget SDK, which is not a developer platform; Meta may change or suspend such use under its terms. The integration is experimental.
- Guardian governs application-mediated operations only — it is not an operating-system sandbox.
- Time Machine restores are staged and journaled, not globally atomic.
- Interface translation covers the UI; some long help texts and dynamic reports remain in PT-BR.
- Graphical and audio behaviour were validated by the author using the installed build, not by automated rendering tests; no multi-hour memory-leak soak test was run.
- Distribution today is Windows-first; the portable ZIP is documented rather than attached to the release because of its size (~104 MB).

## Lessons & next steps — What this experiment argues

Three lessons survived contact with reality. **Memory changes the relationship** — an agent that can search the project's real history answers differently from one that starts cold. **Permissions are a feature users can feel** — a profile switch that visibly governs the agent turns trust from a promise into an interface. And **history is the real product** — checkpoints, audit logs and timelines are what let a human delegate with confidence instead of hope.

Next: publish the prepared CI workflows, simplify first-run pairing, widen language coverage, and keep the demos honest. The repository is open; issues and discussion are welcome there.

### Credits

Designed and directed by Vinícius Ribeiro Chaves (SilverBadger Research). Developed in collaboration with Muse AI. Built with Electron, Monaco Editor and xterm.js. The Muse connection uses the official Muse Gadget SDK (Apache-2.0 code; service terms remain Meta's). Muse Studio V is independent and experimental — not affiliated with or endorsed by Meta.
