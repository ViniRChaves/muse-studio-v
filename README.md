<div align="center">

<img src="branding/final/png/app-icon-256.png" alt="Muse Studio V" width="128">

# Muse Studio V

### *Build beyond the editor.*

An independent, open-source desktop IDE with experimental Muse integration, project memory, agentic workflows, and creative tools.

![version](https://img.shields.io/badge/version-6.2.2-6899ED) ![Electron](https://img.shields.io/badge/Electron-45.5.0-47848F) ![tests](https://img.shields.io/badge/tests-54%20files%20green-1D9E57) ![license](https://img.shields.io/badge/license-MIT-F0F0F2)

**[Leia em Português (Brasil) →](README.pt-BR.md)**

</div>

![Muse Studio V — workbench](docsV/shots-v2/v2-projeto.png)

> A real capture of the application (light theme). More captures and before/after comparisons in [`docsV/quality-lab/`](docsV/quality-lab/index.html).

---

## What it is

**Muse Studio V** is a cross-platform desktop IDE (Windows, macOS and Linux) built on Electron 45 and the Monaco editor (the same core as VS Code). The difference: the agent panel talks to **your Muse** through a local file-based bridge, using the **official Muse Gadget SDK** — the same mechanism that lets Muse operate paired devices. You open a project, describe the task, and Muse works with its own tools on your account, while the app handles files, safety checkpoints, Git, exports and organization.

The project started as a personal tool and was rebuilt over several generations (3.0 → 4.0 NEXUS → 5.0 ASCENSION → **V**). The **FOUNDATION update (6.1.0)** consolidated the base: Electron moved to a security-supported line, Guardian 2.0, Time Machine 2.0, Bridge 3.0, a real PTY terminal, secret detection on exports, and real end-to-end tests of the main flows.

The **PUBLIC READY update (6.2.0)** makes the project installable by anyone: a three-OS CI matrix, a Platform Adapter, self-contained installers and packages for Windows, macOS and Linux, a first-run Setup Wizard, an Explore Mode that needs no Muse account, an Agent Review Center for checkpoint diffs and per-file restore, a Connection Doctor, an Update Center, and a modular Agent Provider Interface with the Muse Gadget Adapter as its only implementation. Platform support is stated honestly in [`docs/PLATFORM_SUPPORT.md`](docs/PLATFORM_SUPPORT.md) — a generated build is never presented as a validated platform.

The **POLISH & RELIABILITY update (6.2.1)** adds no features: it is a full audit-and-repair release. The 6.2.0 packages shipped without the Monaco/xterm frontend (a packaging defect); 6.2.1 generates those files from pinned dependencies and adds a permanent Release Integrity Gate that runs the packaged app before any release can publish. It also fixes bridge reply recovery (late replies are recovered, tasks are never resent), a shutdown hang with terminals open, chat draft resurrection, Markdown tables, small-window layout, and a series of resource leaks. The complete audit trail lives in [`docs/qa/`](docs/qa/). **6.2.2** is a patch release on top of it: it resolves the one open observation from that audit (OBS-001, an intermittent macOS CI failure — a measurement race in the bridge crash-recovery test, identified with community help in issue #3); no product code changed.

## Features

**Workbench**
- Activity bar, 9 professional menus (File, Edit, View, Project, Agents, Terminal, Tools, Export, Help), Command Center (Ctrl+K) and a status bar with real data (bridge, project, Git, tasks, problems, cursor).
- Layouts: Agent, IDE, Preview, Game Studio and Focus; resizable panels with per-project saved state; chat on the right or the left; **F11 = native fullscreen**.
- **Interface language**: Português (BR), English or Español (Settings → General), without changing the identifiers stored in your data.
- A **Setup Wizard** on first launch: platform detection, Muse connection (or Explore Mode without an account), first project and quick preferences — in Português, English and Español.

**Editor (Monaco 0.45)**
- Tabs with pin/dirty/split, clickable breadcrumbs, document outline, Markdown and page preview.
- A **Problems** tab with real Monaco diagnostics (click to jump to the line).
- Git decorations in the tree (new/modified/deleted from real `git status`) and branch + change count in the status bar.
- Agent actions over the selection (explain, fix, refactor, tests, document, security) and **VS Code-style shortcuts** (see table below).

**Muse agent (the bridge)**
- Per-project sessions, 9 work modes, `/` commands, `@file` references, image attachments, history persisted in SQLite.
- **Bridge 3.0**: a queue with atomic writes, persistent deduplication by full task identity, a watchdog with honest timeouts, cancellation that distinguishes "before send" from "after send", and crash recovery that never resends tasks.
- **Guardian 2.0**: permission profiles (Read Only, Workspace, Developer, Administrative, Custom) applied to every IDE-mediated operation, with a local audit log of sensitive operations and denials. The exact scope — and what the Guardian does **not** control (Muse's direct actions via the Gadget SDK) — is documented in [`docs/FOUNDATION_GUARDIAN.md`](docs/FOUNDATION_GUARDIAN.md).
- **Time Machine 2.0**: checkpoints with SHA-256 content deduplication, integrity verification, staged restore with a mandatory safety checkpoint, per-file selective restore and configurable retention.
- The app **never invents** streaming, tokens or metrics: the SDK does not expose them, and the UI only shows what is real.

**Terminal**
- A line terminal (CMD/PowerShell/Bash) and a **real PTY terminal** (ConPTY on Windows, xterm.js): interactive sessions, ANSI colors, resizing, Ctrl+C.

**Tool centers**
Agent Teams (editable roles), Memory & Context Engine (FTS5), Skills & Extensions with a Skill Factory, local Automations, an Export Center (with **possible-secret detection** and confirmation before exporting), Build & Release, Quality Lab, Visual Intelligence, Performance Lab, a Diagnostics Center with a **Connection Doctor** and an **Update Center**, an **Agent Review Center**, Time Machine and a Task Center with long tasks in chained steps (~600 s per send).

**"Studio V" Design System**
- Semantic tokens and **5 themes** applied everywhere, including Monaco: Studio Dark, Studio Light, Studio Midnight, Studio OLED and Studio Custom (your own color).
- WCAG contrast verified by automated measurement (text ≥ 7:1; accent-as-text ≥ 4.5:1 across all themes and colors), visible focus, reduced motion respected.

## How the bridge works

```mermaid
flowchart LR
    A[Muse Studio V<br/>Electron] -->|task .json files| B[(Bridge folder<br/>inbox / outbox / status)]
    C[Node.js watcher] -->|reads and runs| B
    C -->|musegadget send-user-msg| D[Muse Gadget SDK<br/>paired device]
    D --> E[Your Muse account<br/>per-project session]
    E -->|reply| D --> C --> B -->|reply .json| A
```

- The app writes tasks into a local folder; a small Node watcher delivers each task to your Muse with the official `musegadget` CLI, in a per-project session of its own, and returns the reply.
- **The bridge is local**: task files live on this machine; the project runs no server, opens no ports and stores no API keys in the code. Authentication is your Muse account's and your paired device's.
- This repository **contains nobody's credentials, tokens or connections** — every user connects **their own** Muse (steps below).

## Use it with your own Muse

Prerequisites: a **Muse** account, the Muse app, the **Muse Gadget SDK** installed on your PC with the **PC paired as a gadget** on your account (on Windows, WSL2), and **Node.js**.

1. **Create the bridge folder** — the app detects the bridge folder automatically (Platform Adapter); the historical default on the author's machine was `<your-home>/Desktop/Desktop/MUSE-STUDIO/bridge`. You don't need to create the subfolders: the watcher creates `inbox`, `outbox`, `status`, `cancel`, `sessions`.
2. **Copy the watcher** [`bridge/bridge-watcher.js`](bridge/bridge-watcher.js) into the `bridge` folder.
3. **Start the watcher** in the environment where the Gadget SDK lives (WSL/Linux):
   ```sh
   cd ~/Desktop/Desktop/MUSE-STUDIO/bridge   # adjust to your path
   sh /path/to/bridge/boot-watcher.sh
   ```
   If `musegadget` is not on the watcher's default path, set `MUSEGADGET_BIN=/path/to/musegadget`.
4. **Open Muse Studio V** and a project. The status bar shows the bridge state from `heartbeat.json`.
5. **Send a task** in the Muse panel. The watcher automatically creates a session of your Muse per project (`sessions/*.json`, random UUID) and the reply appears in the chat when the task finishes.

Problems? Check `bridge/watcher.log`, `heartbeat.json`, and whether your gadget is online in the Muse app. The application starts and works **without the bridge** for everything local (editor, files, terminal, Git, checkpoints).

## Download and install

Installers and packages are built by CI for every release — get them from the **Releases** page and verify the published SHA-256 checksums:

| Platform | Downloads |
|---|---|
| Windows 10/11 (x64) | `Muse-Studio-V-Windows-Setup.exe` (installer) · `Muse-Studio-V-Windows-Portable.zip` |
| macOS (Apple Silicon) | `Muse-Studio-V-macOS-arm64.dmg` · `.zip` |
| macOS (Intel) | `Muse-Studio-V-macOS-x64.dmg` · `.zip` |
| Linux (x64) | `Muse-Studio-V-Linux-x86_64.AppImage` · `Muse-Studio-V-Linux-amd64.deb` · `Muse-Studio-V-Linux-x86_64.tar.gz` |

Honest status (details in [`docs/PLATFORM_SUPPORT.md`](docs/PLATFORM_SUPPORT.md)): Windows is the validated platform; macOS and Linux builds are experimental. Builds are **not code-signed**: Windows SmartScreen and macOS Gatekeeper will warn on first launch. Your data lives in the per-OS app data folder (`%APPDATA%\muse-studio` on Windows) — **updates never delete it**.

The legacy 6.1 installer (`Instalar-Muse-Studio-V.exe`, source in [`installer/`](installer/README.md)) remains available on the v6.1.0 release.

## Run from source

```sh
git clone https://github.com/ViniRChaves/muse-studio-v.git
cd muse-studio-v/src
npm install            # better-sqlite3 13 (N-API: the same binary serves Node and Electron 45)
# Monaco 0.45 (MIT): fetch the official package and copy the vs folder
npm pack monaco-editor@0.45.0 && tar -xzf monaco-editor-0.45.0.tgz \
  && mkdir -p renderer/vendor/monaco && cp -r package/vs renderer/vendor/monaco/vs
# xterm 5.5 + fit addon (MIT): fetch the official packages and copy the browser builds
npm pack xterm@5.5.0 && tar -xzf xterm-5.5.0.tgz \
  && mkdir -p renderer/vendor/xterm && cp package/lib/xterm.js package/css/xterm.css renderer/vendor/xterm/
npm pack @xterm/addon-fit@0.10.0 && tar -xzf xterm-addon-fit-0.10.0.tgz \
  && cp package/lib/addon-fit.js renderer/vendor/xterm/
npx electron@45 .      # or use an existing Electron 45 runtime
```

Honest build notes:

- The distribution build (`node tools/build-dist.js`) assembles the app folder from an Electron 45.5.0 runtime: set `NEXUS_ELECTRON_RUNTIME=/path/to/runtime` and `NEXUS_WIN_MODULES=/path/to/node_modules-win` (Windows-prepared modules), or place them under `~/muse-studio-runtimes/`.
- The bridge watcher runs separately (see above) — the app works without it for everything that isn't the agent.

## Main shortcuts

| Shortcut | Action |
|---|---|
| Ctrl+K | Command palette |
| Ctrl+P | Go to file |
| Ctrl+S | Save |
| Ctrl+` | Terminal |
| F11 | Fullscreen (native) |
| Ctrl+/ | Toggle comment (editor) |
| Ctrl+D | Next occurrence (editor) |
| Alt+↑/↓ | Move line (editor) |
| Ctrl+Shift+D | Duplicate line (editor) |
| Ctrl+Shift+U / Ctrl+U | Uppercase / lowercase (editor) |
| Alt+J | Join lines (editor) |
| F1 | Editor commands (Monaco) |

The full list is under **Help → Keyboard shortcuts** in the app; application shortcuts are remappable in Settings → Shortcuts.

## Tests

```sh
cd src && npm test
```

**48 automated test files** (core, Guardian, Time Machine, bridge, secret detection/export, PTY, i18n, measured contrast, interface and privacy contracts, adversarial audit), all green, plus a **real E2E** of the 20 main flows driven over CDP against the actual application — including a real task to Muse with a verified file change (`docs/FOUNDATION_QUALITY_LAB.md`, harness in `src/tests/ql/`). The honest classification of the suites (contract vs behavioral vs measurement, simulated vs real) is in that document.

## Repository structure

| Folder | Contents |
|---|---|
| `src/` | The application (main, preload, renderer, core, tests, tools) |
| `bridge/` | The bridge watcher + start script (copy into the bridge folder) |
| `branding/` | Complete brand kit: V symbol, lockups, SVG/PNG/ICO icons, brand manual |
| `installer/` | Installer source (C# WinForms, no dependencies) + build instructions |
| `docs/` | FOUNDATION reports (6.1.0), the privacy audit, and 4.0-generation documents |
| `docs41/`, `docs50/` | Reports from generations 4.1 and 5.0 |
| `docsV/` | The V mission (6.0.0): audit, design system, per-milestone reports, Quality Lab, changelog and manual |

## Documentation

- [User manual (PT)](docsV/MANUAL-V.md) · [Changelog](CHANGELOG.md) · [Portuguese README](README.pt-BR.md)
- ["Studio V" Design System](docsV/DESIGN_SYSTEM.md) · [Brand manual](branding/BRAND.md)
- FOUNDATION: [Guardian 2.0](docs/FOUNDATION_GUARDIAN.md) · [Time Machine 2.0](docs/FOUNDATION_TIME_MACHINE.md) · [Bridge 3.0](docs/FOUNDATION_BRIDGE.md) · [Privacy](docs/FOUNDATION_PRIVACY.md) · [PTY terminal](docs/FOUNDATION_TERMINAL.md) · [Quality Lab](docs/FOUNDATION_QUALITY_LAB.md) · [Final report](docs/FOUNDATION_FINAL_REPORT.md)
- [Visual Quality Lab](docsV/quality-lab/index.html) — before/after and measured audits

## Known limitations

- No response streaming and no token/model metrics — the Gadget SDK does not expose them; each bridge send is limited to ~600 s (long tasks advance in chained steps).
- The Guardian controls IDE-mediated operations; it is **not** a sandbox over the actions Muse itself performs on the paired device through the Gadget SDK (see `docs/FOUNDATION_GUARDIAN.md`).
- The executable is unsigned; the `.exe` file icon in Explorer is Electron's default (shortcuts, window and taskbar use the V symbol).
- macOS and Linux builds are experimental (see the platform matrix); the Muse integration is validated end to end only on Windows (WSL2 route).
- Some flows with native Windows dialogs (saving the export ZIP, choosing a folder) require the interactive session; the automated verification of those points is recorded as such in the reports.
- Use of the Gadget SDK is governed by the SDK's own terms and is intended for the user's own Muse account (see `docs/FOUNDATION_GADGET_SDK.md`).

## Credits

Created and maintained by **Vinícius Ribeiro Chaves** — [github.com/ViniRChaves](https://github.com/ViniRChaves) · SilverBadger Research.

**Muse Studio V is an independent project. It is not made, endorsed or sponsored by Meta.** Muse and Meta are trademarks of Meta Platforms, Inc.; the names are used only to describe what this project connects to.

Built in collaboration with **Muse** (Meta AI), which is also the agent the application connects to. The V symbol and the design system are original work of this project. Monaco is © Microsoft (MIT); Electron is © OpenJS Foundation (MIT); xterm.js (MIT).

## License

[MIT](LICENSE) © 2026 Vinícius Ribeiro Chaves — use, modify and distribute, keeping the copyright notice. The MIT license covers this repository's code; access to the Muse service and the Gadget SDK is governed by Meta's respective terms. Third-party components keep their own licenses.
