# FOUNDATION — Terminal PTY (2026-12-01)

## Investigacao
- O terminal por linhas (pipes) ja existia e continua disponivel; a limitacao conhecida era a ausencia de PTY (aplicacoes TUI nao funcionam por pipes).
- `node-pty` classico: exigiria recompilacao nativa para o ABI do Electron (node-gyp + MSVC) — inviavel nesta maquina (sem MSVC) e fragil a cada atualizacao do Electron.
- `@lydell/node-pty` 1.1.0: fork com binarios **N-API pre-compilados** por plataforma (win32-x64 usa o ConPTY do proprio Windows 10/11). Sem compilacao.
- **Prova em Electron 45.5.0 (Windows 10 19045), antes de integrar**: spawn de `powershell.exe` via ConPTY, expressao `$((40+2))` avaliada e devolvida (`PTY_OK_42`), `resize` funcional, fluxo com sequencias ANSI reais.

## Implementacao
- `core/term.js`: sessoes PTY (`createPtySession`, `ptyWrite`, `ptyResize`, `ptyClose`, `ptyList`, `ptyAvailable`) com carregamento preguicoso do modulo — sem o modulo, a app continua a funcionar com o terminal por linhas e a UI informa a indisponibilidade.
- IPC: `term-pty-open` (capacidade Guardian `exec`), `term-pty-write/resize/close/list/available`; dados por eventos `term:pty-data`/`term:pty-exit`.
- UI: botao **+ PTY** no painel de terminais; cada sessao PTY e um separador proprio com **xterm.js** vendored (`renderer/vendor/xterm`, xterm 5.5.0 + addon-fit) e redimensionamento por fit. Os scripts do xterm carregam **antes** do loader AMD do Monaco — caso contrario o UMD regista-se como modulo AMD e os globais nao aparecem (encontrado e corrigido na validacao ao vivo).
- Distribuicao: `@lydell/node-pty` + `@lydell/node-pty-win32-x64` (560 KB) entram nos modulos Windows da build, como o better-sqlite3.

## Verificacao
- Suite `tests/f5.js` (9 casos, caminho Unix no WSL): disponibilidade, eco avaliado, fluxo ANSI bruto, **resize confirmado por `stty size` (40 120)** — so possivel com PTY real — fecho e erro honesto ao escrever apos o fecho.
- Ao vivo na build de teste (Electron 45.5.0): `termPtyAvailable` ok, sessao aberta na raiz do projeto real, comando avaliado (`PTY_APP_42`), clique no botao + PTY monta o xterm e mostra o prompt real `PS C:\...\projeto-demo>`.

## Limites honestos
- O xterm usa o tema escuro proprio tambem com o tema claro da app (convencao habitual em terminais).
- Sessoes PTY nao persistem entre reinicios da app (o processo shell morre com ela), tal como as sessoes por linhas.
- No Linux/macOS o shell e o do utilizador (`$SHELL`); a prova ConPTY e especifica do Windows.
