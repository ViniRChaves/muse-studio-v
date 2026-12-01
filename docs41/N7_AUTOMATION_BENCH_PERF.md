# NEXUS 4.1 — N7: Automation Studio, Benchmark e Performance Lab (2026-12-01)

## Automation Studio (core/automation.js)
Automacoes locais com a fronteira escrita no produto: so correm com a app aberta, a ponte ativa e a sessao Muse disponivel — nunca com o PC desligado. Gatilhos: intervalo (minutos), ficheiro alterado (mtime vigiado, primeira leitura regista a base sem disparar) e ao abrir o projeto (uma vez por sessao da app). Acoes: tarefa Muse (sessao propria 'automacao'), comando no terminal (one-shot com timeout), checkpoint, indexacao. Limites: maximo de execucoes por dia por automacao, avaliacao a cada 60 segundos, e TODAS as execucoes ficam registadas com resultado (OK/ERRO + detalhe). Distincao mantida: isto nao e a automacao da plataforma Muse (tarefas agendadas do servico); e automacao local da app.

## NEXUS Benchmark (core/benchmark.js)
5 configuracoes comparaveis (Chat sem contexto; Code com contexto; Plan->Build; Equipa developer+qa; Autopilot Equilibrado) x 3 tarefas padrao (explicar o projeto; funcao utilitaria com teste; pagina HTML simples). Pontuacao local e verificavel: ficheiros esperados existentes (40) + teste da tarefa a passar de verdade (40) + bonus de rapidez (ate 20). Resultados registados e agregados por configuracao. Limitacoes escritas na interface e aqui: nao e ranking oficial de modelos; o modelo e o da conta do utilizador e nao e exposto; amostra pequena; tempos variam com a carga da conta. Serve para comparar FLUXOS do NEXUS.

## Performance Lab
- Arranque medido por dentro: timestamp no arranque do processo principal ate ao did-finish-load da janela, guardado (startup_ms) e mostrado no Lab — substitui a medicao externa enviesada do N0.
- Medicoes sob demanda do projeto aberto: listar diretorio, indexar, pesquisar (core/perf.js timeIt).
- Prova com projeto grande: fixture de 3000 ficheiros (30 modulos x 100) — listDir, indexacao completa e incremental e pesquisa funcionam e devolvem tempos reais (teste N7).

## Testes
N7: 14/14. Suite total: 213/213.
