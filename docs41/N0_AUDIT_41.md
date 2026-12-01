# NEXUS 4.1 — N0: Auditoria e baseline (2026-11-30)

## Preservacao
- Backup completo da 4.0: ~/backups/muse-studio-nexus-4.0-20261130/ (instalada + fonte + userdata, 947 MB). SHA-256 do exe instalado == copia: 8ea1e5e832a9150a...
- v3.0 continua preservada em ~/backups/muse-studio-v3.0-20261130/.

## Ambiente
- Disco C: 34 GB livres (confirmado; o utilizador libertou espaco). WSL: 947 GB livres.
- Ponte oficial: heartbeat fresco, estado idle, pid 3827, versao 2, fila vazia. INTEGRA.
- Suite existente: 131/131 PASS (26 v3 + M1 12 + M2 16 + M3 17 + M4 14 + M5 20 + M6 14 + M7 12).

## Baseline de desempenho (tools/perf.js + app instalada)
- listDir 1 nivel (fixture 601 ficheiros): ~25 ms (primeira leitura fria; ~5 ms quente no M7).
- Indexacao inicial 601 ficheiros: ~163 ms; incremental sem alteracoes: ~10 ms.
- Pesquisa FTS: ~3,7 ms. Pagina de historico (5000 msgs): ~0,75 ms.
- App instalada: 5 processos Electron, ~435 MB RAM no total apos arranque.
- Arranque ate a pagina responder por CDP: ~27 s medidos COM sobrecarga do metodo (interop cmd + polling de 1s + curl do Windows por tentativa) — numero de referencia grosseiro, a remediar no N7 com medicao interna (timestamp de arranque gravado pela propria app).

## Compatibilidade de dados
- Todas as tabelas sao criadas com CREATE TABLE IF NOT EXISTS de forma aditiva (projects, sessions, messages, settings, project_memory, file_index, team_roles, team_tasks, autopilot_runs, skill_runs, quality_runs). Sem migracoes destrutivas: a base da v3 abre na 4.0 e a da 4.0 abre na 4.1. A 4.1 deve manter esta regra.

## Revisao funcional da 4.0 instalada (lacunas reais encontradas)
1. FUNCIONALIDADES ESCONDIDAS: Equipas, Autopilot, Memoria, Skills, Quality Lab e Visual so existem como comandos da paleta. Sem interfaces dedicadas — viola a diretriz do utilizador e e a maior lacuna de UX. (N2/N6/N8)
2. MODOS FRACOS: core/context.js tem poucos modos genericos (chat/dev); nao existem os 9 modos com comportamento distinto pedidos. (N2)
3. AUTOPILOT RIGIDO: plano fixo de 10 etapas identico para qualquer objetivo; sem criterios de aceite por etapa, sem replanejamento, sem niveis de profundidade. (N2)
4. PAPEIS INCOMPLETOS: faltam Orchestrator, Frontend, Backend, Asset Creator; instrucoes dos papeis nao editaveis na interface. (N3)
5. SEM ISOLAMENTO GIT: worktrees nao investigados; protecao atual = bloqueio por ficheiros declarados + checkpoints. (N3)
6. MEMORIA SO LOCAL: project_memory e por projeto; nao ha memoria global, deduplicacao, expiracao nem fontes/referencias. (N4)
7. SKILLS BASICAS: manifesto sem dependencias/parametros/testes; scripts sem permissoes declaradas nem origem. (N4)
8. VISUAL SEM DIFF: comparacao por hash/dimensoes apenas; sem diff de pixels, sem resolucoes, sem ciclo automatico capturar->corrigir->recapturar. (N5)
9. GAME STUDIO: pixel art sem selecao, onion skin, timeline, tilesets/mapas, pipeline de assets reutilizavel. (N5)
10. TERMINAL SEM PTY: pipes (documentado); TUIs nao funcionam. node-pty por investigar com o espaco em C: agora disponivel. (N6)
11. CHAT: sem pesquisa no historico, sem biblioteca de prompts, sem rascunhos por conversa (ha recuperacao de texto nao guardado no editor, nao no composer), sem timeline de eventos da ponte. (N6)
12. SEM COMMAND CENTER nem Automation Studio nem Benchmark. (N6/N7)
13. PROJECT INTELLIGENCE inexistente como vista: ha diagnostico por script de skill, mas nao uma central do projeto. (N6)
14. Arranque sem timestamp interno; medicao de desempenho da app e indireta. (N7)

## Plano 4.1 (criterios de aceite por marco em cada relatorio)
N1 Guardian 2.0 (auditoria de seguranca completa + correcoes). N2 Intelligence Engine + 9 modos reais + Autopilot 2.0 adaptativo com niveis. N3 Agent Teams 2.0 (novos papeis, UI dedicada, worktrees investigados). N4 Memory 2.0 + Skill 2.0. N5 Visual 2.0 (diff de pixels real com descodificador PNG proprio, ciclo automatico) + Game Studio 3.0 (asset pipeline). N6 Editor/terminal PTY/chat/Command Center/Project Intelligence. N7 Automation Studio + Benchmark + Performance Lab. N8 Redesign premium com interfaces dedicadas + 3 ciclos visuais CDP. N9 Desafios A/B/C em projetos descartaveis + pacote 4.1 + entrega.
