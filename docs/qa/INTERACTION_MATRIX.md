# INTERACTION MATRIX — Muse Studio V 6.2.0 (Cycle 1, in progress)

Method labels: UI-CDP = real clicks/state in the installed app via CDP
on an isolated profile; API-CDP = the app's own studio.* IPC surface
exercised in the real app with on-disk verification; SRC = verified in
source where a native OS dialog makes automation inapplicable (the
dialog itself is the human step, by design). 178 interactive elements
are inventoried (all id-referenced in app.js); this matrix records the
areas exercised so far with observed results.

## Coverage reconciliation (required by the 2026-12-01 addendum)
- 334 = element ids in static index.html (ALL elements: containers,
  panels, labels, views + interactive controls).
- 178 = interactive-tagged elements WITH ids (live DOM count agrees:
  178). Static count by tag: 123 buttons, 31 inputs, 18 selects,
  6 textareas, 2 links.
- 368 = interactive elements in the LIVE DOM (adds 55 static buttons
  without ids — menu bar etc. — plus dynamically rendered controls).
- Plus: per-item dynamic controls (project cards, tree items, tabs,
  checkpoint/session/message rows), 6 custom context menus, modal
  system, and the Monaco subsystem (vendored editor with its own
  find/replace, hover and context menu — currently DEAD in the
  shipped build, BUG-004). Coverage is reported per area below with
  the observed consequence, never by code reference alone.



| Area / control | Method | Result | Evidence |
|---|---|---|---|
| First run: Setup Wizard appears | UI-CDP | PASS | Fresh profile opens on welcome + wizard |
| Wizard: language PT/EN/ES choices | UI-CDP | PASS | 3 language buttons visible |
| Wizard: Skip | UI-CDP | PASS | Wizard hides, Home controls present |
| Wizard: Next | UI-CDP | PARTIAL | Click accepted; step marker not readable via DOM selectors used — retest with content diff |
| Home: new/open/import buttons present | UI-CDP | PASS | btn-new-proj, btn-open-folder, btn-import-git visible |
| Create project (template vazio) | API-CDP | PASS | Project row + README.md on disk |
| Create project (template godot) | API-CDP | PASS | project.godot, main.gd, main.tscn, README.md |
| Templates list (10) | API-CDP | PASS | vazio, site-html, node-api, node-cli, python, electron, jogo-html5, godot, lib-js, automacao |
| Duplicate project name | API-CDP | PASS | Rejected with clear message |
| Invalid project name | API-CDP | PARTIAL | Sanitized to "bad-name--" silently (BUG-003, P3) |
| Open project in UI | UI-CDP | PASS | view-app becomes visible |
| Write + read file in project | API-CDP | PASS | Round-trip content + size + hash returned |
| Guardian: unregistered root write/read | API-CDP | PASS | Rejected "Pasta nao registrada como projeto" |
| Guardian: ../ escape | API-CDP | PASS | Rejected "Caminho fora da pasta do projeto" |
| Explorer tree | API-CDP | PASS | Lists project files with rel paths |
| Time Machine: create checkpoint | API-CDP | PASS | Manifest id + file count |
| Time Machine: restore reverts content | API-CDP | PASS | Post-checkpoint file removed; content reverted |
| Time Machine: safety checkpoint | API-CDP | PASS | "antes-de-restaurar-*" present with the removed file inside |
| Terminal: line exec (echo) | API-CDP | PASS | code 0, exact stdout, 40 ms |
| Terminal: PTY availability | API-CDP | PASS | {ok:true} on Windows (ConPTY) |
| Settings: theme set/get persists | API-CDP | PASS | theme=oled read back |
| Skills: list | API-CDP | PASS | 16 skills |
| Context Engine: index | API-CDP | PASS | FTS on; counts returned |
| Context Engine: search | API-CDP | PASS | Finds README.md with correct snippet |
| Project Memory: list | API-CDP | PASS | 0 entries on fresh project |
| Quality Lab: detect | API-CDP | PASS | [] on README-only project |
| Connection Doctor | API-CDP | PASS | Checks array (platform ok, ...) |
| Update Center: check | API-CDP | PASS | current 6.2.0 = latest 6.2.0, newer:false (live GitHub) |
| Bridge status | API-CDP | PASS | alive, idle, heartbeat fresh (deployed v3) |
| Export Center: preview | API-CDP | PASS | files/bytes/warnings computed (1 file, 26 B, none) |
| Export ZIP | SRC | PASS (by design) | Native save dialog; export BLOCKED when possible secrets detected until preview+ack (main.js:251) |
| Export conversation / assets; project add/duplicate/import; pick-file | SRC | NATIVE DIALOG | Same dialog pattern (main.js:146,246,249,252,253,354) |

| Chat: send real task via bridge | API-CDP | PASS | Task task-mx50q103-dec113; working -> done in ~8 s; reply exactly "QA_CHAT_OK" |
| Chat: history persisted (DB) | API-CDP | PASS | user + assistant rows with same task_id |
| Chat: switch project mid-task | UI-CDP | PASS | qa-proj1 -> qa-godot -> qa-proj1; reply landed in the right session |
| Chat: activity indicator (chatActive) | API-CDP | OBSERVE | Returned [] ~1-2 s after send while task later showed working; possible registration lag — retest in chat audit |
| Restart: settings/projects/sessions/history persist | UI-CDP | PASS | theme=oled, 3 projects, history intact after relaunch; wizard not reshown |
| Editor: open file (Monaco) | UI-CDP | **FAIL** | Blank pane; __monaco undefined; vendor/ missing from package (BUG-004) + fallback never shows (BUG-005) |

| Chat: UI send + indicators | UI-CDP | PASS | "a trabalhar" imediato; chatActive confirma em <=400 ms |
| Chat: draft save/restore across projects | UI-CDP | PASS | Rascunho guardado (400 ms debounce) e restaurado verbatim |
| Chat: sent text resurrects as draft | UI-CDP | **FAIL** | BUG-008 (P3) |
| Chat: Markdown rendering | SRC | PARTIAL | Seguro (escape-first, XSS-safe); tabelas e listas ordenadas nao renderizam (BUG-006, P3) |

| Themes: cycle all 5 live | UI-CDP | PASS | Temas aplicam sem reload; fundos distintos e corretos |
| Resolutions 1920/1366/1024 | UI-CDP | PASS | Sem overflow horizontal; chat acessivel |
| Resolution 800x600 | UI-CDP | **FAIL** | Overflow horizontal ~101 px (BUG-010, P3) |
| Terminal PTY open (shipped build) | UI-CDP | **FAIL** | Sessao orfa + separador morto (BUG-009, P3) |

Pending areas: Monaco editing flows (type/save/dirty/tabs/find-replace),
file-explorer context menus via UI, chat send flow (real bridge task),
Pixel Art editor controls, Game Studio panels, themes x resolutions
matrix, i18n full pass, keyboard-only navigation, notifications,
sessions management, Review Center UI, long tasks/teams UI.
