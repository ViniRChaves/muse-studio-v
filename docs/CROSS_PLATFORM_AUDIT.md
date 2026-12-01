# Auditoria Multiplataforma — Muse Studio V 6.1.0 (2026-12-01)

Metodo: varredura do codigo (`process.platform`, `powershell`, `cmd.exe`,
`win32`, caminhos absolutos), leitura dos workflows, dos scripts de build e
dos relatorios FOUNDATION/SHOWCASE. Severidade: ALTA bloqueia a plataforma;
MEDIA degrada; BAIXA e localizada.

## Incompatibilidades encontradas

| # | Componente | Problema | Sev. |
|---|---|---|---|
| 1 | `src/main.js` (linha 59) | Diretorio padrao da bridge codificado para a maquina do autor: `~/Desktop/Desktop/MUSE-STUDIO/bridge`. Noutro computador (qualquer SO) o padrao nao existe. Tem de virar definicao configuravel com padrao por plataforma e selecao no Setup Wizard. | ALTA |
| 2 | `src/tools/build-dist.js` | Build 100% Windows: 0 verificacoes de plataforma, referencia `APPDATA`, assume `.exe`, runtime Electron e `node_modules` Windows pre-instalados manualmente. Sem caminho de empacotamento macOS/Linux. | ALTA |
| 3 | `installer/InstalarNexus.cs` | Instalador Windows-only (por desenho) e **nao autossuficiente**: exige a pasta `App` irma. A release publica nao permite instalar so com o download. | ALTA |
| 4 | CI (`.github/workflows/ci.yml`) | Sem job macOS; job Windows falha em `npm ci` (passo 4) — causa exata no runner por diagnosticar com logs; sem passos de build/empacotamento nem verificacao de artefatos. | ALTA |
| 5 | `src/core/term.js` | `shellCommand` conhece `powershell`/`cmd`/`bash`; falta `zsh` (padrao macOS) e deteccao do shell do utilizador (`$SHELL`). PTY via `@lydell/node-pty` tem prebuilds mac/Linux — validar por plataforma na CI. | MEDIA |
| 6 | `src/core/tools.js` | Lancamento de ferramentas externas com referencias `powershell`/`cmd.exe` (3+1 ocorrencias); precisa de adaptacao por plataforma. | MEDIA |
| 7 | Bridge + watcher | O watcher corre hoje em POSIX (WSL). No Windows nativo depende do WSL; no macOS a disponibilidade oficial do Gadget SDK/CLI tem de ser verificada na documentacao oficial antes de qualquer promessa (seccoes 7 e 25 da missao). | MEDIA |
| 8 | `src/core/files.js`, `guardian.js`, `builds.js` | 1–2 verificacoes `win32` cada; logica baseada em `path` — risco baixo. Sensibilidade a maiusculas do sistema de ficheiros e symlinks nunca testados fora do Windows/WSL. | BAIXA |
| 9 | Vendor (Monaco/xterm) | Obtidos via npm conforme README — portavel. A CI tem de os obter de forma reproduzivel nas 3 plataformas. | BAIXA |
| 10 | Atalhos/menus | Aceleradores assumem Ctrl; macOS espera Cmd — tratar na camada de plataforma (o Electron resolve `CommandOrControl`, e preciso auditar os literais). | MEDIA |

## O que ja esta correto

- Dados do utilizador via `app.getPath('userData')` — diretorio certo por SO (AppData / Application Support / XDG) sem codigo especifico.
- Zero caminhos com o nome do autor em `core/`, `main.js` e `app.js` (varredura `vinic|327RRN3` = 0; guardado pelo teste f8).
- Suite de testes ja corre verde em Linux (CI) e Windows local; o F3 auto-ignora-se no Windows com aviso explicito e o F5 prova ConPTY.
- Dependencias nativas sao N-API/prebuild (`better-sqlite3` 13.2.0, `@lydell/node-pty` 1.1.0) — portaveis por desenho, a validar na matriz.

## Plano de correcao (ordem da missao)

1. CI com matriz real e diagnostico do `npm ci` no Windows (sec. 4).
2. `core/platform.js` — Platform Adapter: diretorios, shell, abertura externa, atalhos, bridge (sec. 5).
3. Empacotamento com electron-builder: NSIS + ZIP (Windows), DMG + ZIP (macOS), AppImage + DEB + tar.gz (Linux) gerados na CI (secs. 6–8, 29).
4. Setup Wizard consome o Adapter para deteccao por SO (sec. 10).
