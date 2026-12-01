# MUSE STUDIO 4.0 NEXUS — M0: Auditoria, Backup e Baseline (2026-11-30 22:59-23:10 -03)

## Localizacao (verificado ao vivo)
- Fonte canonico v3.0: ~/muse-studio-build/app3 (WSL) == C:\Users\<utilizador>\Desktop\Desktop\MUSE-STUDIO\app-src (diff: so node_modules a mais no Windows). Git: commit cd590263e81a3fe1e31a9ae025ab811c50a4dd0c (bare ~/muse-studio.git).
- Instalacao: %LOCALAPPDATA%\Programs\Muse Studio (Muse Studio.exe 181 MB). Dados: %APPDATA%\muse-studio\muse-studio.db (52 KB; projects=2, sessions=2, messages=2, settings=13).
- Ponte: bridge/ no projeto Windows; watcher.js ativo (pid 3827, heartbeat fresco, state idle); servico systemd --user muse-bridge.service.
- Conta: comunicacao continua via Gadget SDK oficial (musegadget) na conta Muse do utilizador — events.jsonl mostra task_done ok da sessao do Eclipse as 01:40Z.

## Backup v3.0 (PRESERVADO, verificado)
- ~/backups/muse-studio-v3.0-20261130/ = 1,2 GB: copia integral de MUSE-STUDIO (Windows), muse-studio-build (WSL), instaladao instalada e userdata (db+Preferences).
- SHA-256 do Muse Studio.exe instalado == copia do backup: 8ea1e5e832a9150a1b14a9e766733e405cd2a1506d02b051f1781b132a4220d6.
- Backups anteriores v1/v2 intactos na Area de Trabalho. Rollback = restaurar esta pasta.

## Problemas preliminares: TODOS reproduzidos no codigo
1. main.js:131 prompt truncado: String(text).slice(0,8000) — silencioso. CONFIRMADO.
2. main.js:148 timeoutSec: 600 fixo na ponte. CONFIRMADO.
3. core/term.js: spawn isolado por comando, timeout 30s, sem sessao/PTY/ANSI persistente. CONFIRMADO.
4. core/checkpoints.js:16 ignora ficheiros > 5242880 B (5 MB), sem aviso. CONFIRMADO.
5. core/db.js:31 listMessages LIMIT 300 ORDER BY id ASC = devolve as PRIMEIRAS 300, nao as ultimas. CONFIRMADO.
6. core/files.js: profundidade <5 e out.length>900 (linha 33) — explorador trunca arvores grandes sem aviso. CONFIRMADO.
7. core/bridge.js sendTask: fs.writeFileSync direto de <id>.json na inbox (sem tmp+rename atomico, sem deduplicacao). CONFIRMADO.
8. IPC: handlers recebem root/caminhos crus do renderer (studio:tree/read/write/term/git/checkpoints..., main.js:108-122); root arbitrario nunca validado contra projetos registados; studio:open-external/open-url sem validacao (199-200); project-add-path aceita qualquer caminho (104). A jail de files.js so protege DENTRO do root que o renderer escolher. CONFIRMADO.
9. Distro WSL hardcoded 'Ubuntu-24.04' em main.js:77,84; bridgeDir derivado de caminho fixo. CONFIRMADO.
10. Escrita sem deteccao de conflito: files.writeFile sem hash/versao; Monaco vs agente podem sobrescrever-se. CONFIRMADO (nenhum mecanismo no codigo).
11. Preview: nao ha servidor HTTP proprio; preview = <webview> com loadURL arbitrario incl. file:// (renderer/app.js:322,451) e webviewTag:true (main.js:88) sem will-navigate/new-window policy encontrada. Risco diferente do enunciado, mas real. CONFIRMADO.

## Achados novos da auditoria
A. SUITE DE TESTES NAO REPRODUZIVEL a partir da fonte: app-src/node_modules so tem better-sqlite3 (faltam bindings e file-uri-to-path, presentes apenas no dist/instalado); o .node e ABI Electron (ERR_DLOPEN_FAILED em Node puro) e correr via ELECTRON_RUN_AS_NODE a partir do WSL nao terminou em 125s. Os 26 casos existem (grep: 26 ok(...)); o 26/26 de 30/11 foi obtido no ambiente empacotado. Correcao M1: suite autonoma com runner fixo documentado.
B. DISCO C: 99% cheio — 3,7 GB livres (216 GB). WSL (ext4) tem 949 GB livres. Estrategia: desenvolver e testar no WSL; so o dist final vai para C:. Empacotar exige ~600 MB-1 GB livres em C:.
C. package.json v3 diz 'MUSE STUDIO 2.0' na description e version 3.0.0; sem lockfile, sem scripts, sem electron-builder config na fonte (build foi manual por copias app/app2/app3, dist/dist2 — fragil e duplicado).
D. main.js:46 instrucoes personalizadas truncadas a 2000 chars; anexos @ limitados a 5 ficheiros x 20000 chars (135-136); term slice 2000.
E. Watcher systemd: 'systemctl --user status' fora de sessao de login devolve 'No medium found' — o servico corre, mas o diagnostico a partir de shells nao-login falha (documentar no runbook).

## Baseline
- Testes v3: 26 casos definidos; resultado historico 26/26 (30/11, ambiente empacotado); reproducao hoje BLOQUEADA por A (registado como defeito M1, nao como passe).
- Ponte viva e ociosa; app v3 aberto pelo utilizador (5 processos Muse Studio.exe).
- Nenhuma alteracao feita ao v3 nesta auditoria. Desenvolvimento 4.0 comeca em ~/muse-studio-nexus/src (copia de trabalho).
