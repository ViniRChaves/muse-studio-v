# MUSE STUDIO 5.0 ASCENSION — A0: Auditoria, backup e baseline (2026-12-01)

## Preservacao da 4.1 (verificavel)
- Backup completo em ~/backups/muse-studio-5.0-pre-20261201: codigo-fonte (src, docs, docs41, installer), base de dados real (copia consistente db+wal com checkpoint aplicado e leitura verificada: 5 projetos, 21 definicoes) e watcher da ponte. Manifesto SHA256-MANIFEST.txt (db f4e9f6ea…, package.json 24386891…, watcher.js ec3304d9…).
- Backup anterior da 4.1 (~/backups/muse-studio-nexus-4.1-20261201) intacto. NADA foi apagado.
- A 4.1 instalada continua funcional em %LOCALAPPDATA%\Programs\Muse Studio Nexus (v4.1.0) ate a 5.0 a substituir no A10, com rollback = reinstalar a 4.1 do kit preservado.

## Integridade verificada
- Suite completa da 4.1: 224 PASS, 0 FAIL (reexecutada neste marco).
- Ponte: heartbeat saudavel (watcher pid 12609, v2, idle) e PROVA REAL com nonce: tarefa prova-a0-50 respondeu exatamente "ASCENSAO-A0-OK" pela rota oficial.
- Limite real conhecido e respeitado: --wait do CLI musegadget <= 600 s (corrigido no N9 da 4.1; o Long Task Engine do A4 trabalha DENTRO deste limite, por etapas).

## Baseline (valores reais, 2026-12-01)
- Arranque interno da app instalada: 714 ms (timestamp interno ate did-finish-load).
- BD: 307 KB, 5 projetos registados, 21 settings.
- Pacote dist: 284 MB (Electron). Codigo: main.js + preload + renderer (app.js monolitico) + 25 modulos core.
- Testes: 224 (suites 4.0: 131; 4.1: 93).

## Arquitetura — o que se reutiliza (nao reconstruir)
Todos os modulos core da 4.1 sao estaveis e reutilizados tal como estao: files/guardian (seguranca de caminhos), checkpoints, db (SQLite WAL aditiva), bridge (protocolo de ficheiros + clamp 600), context/context-engine (FTS5, memoria 2.0), modes, intelligence, teams, worktrees, skills, quality, visual/png, gamestudio, diagnostics, automation, benchmark, perf, term, git, search, markdown, diff, tools.
O trabalho da 5.0 concentra-se em: (1) processo principal — menus nativos do Electron, multi-janela, IPC novo (export/build/diagnosticos); (2) renderer — camada de vistas (Home 2.0, centros) sobre a base existente, sem reescrever o editor/chat que funcionam; (3) modulos core NOVOS apenas onde falta capacidade: exportacao, builds, long-tasks, notificacoes, diagnosticos, templates de projeto.
Regras herdadas: BD aditiva (CREATE TABLE IF NOT EXISTS / ensureColumn), caminhos sempre via resolveInside, segredos nunca indexados nem exportados, nenhuma funcionalidade fingida.

## Marcos e criterio de aceite global
A0..A10 conforme a comissao. Cada marco: testes novos + suite total verde, relatorio em docs50/, commit proprio, e verificacao na app real (CDP) quando toca na interface. Cenarios de aceitacao A-J executados no A10 sobre a versao INSTALADA.
