# NEXUS 4.1 — N2: Intelligence Engine, modos e Autopilot 2.0 (2026-11-30)

## Modos de trabalho (core/modes.js) — 9 modos com comportamento distinto
Chat, Code, Plan, Build, Deep Build, Game, Creative, Research, Audit. Cada modo tem instrucoes proprias, criterio de conclusao explicito (acrescentado ao contexto) e flag de escrita: Plan/Audit/Research instruem NAO alterar nada; Build exige testes; Deep Build exige revisao independente do proprio trabalho; Game/Criative trazem especializacao e skills sugeridas. O seletor do chat apresenta os 9 modos (+ Depuracao legado). Aliases antigos (plano/dev/revisao/debug) continuam a funcionar — a suite M2, que verifica os textos antigos, passa sem alteracoes aos testes.

## Intelligence Engine (core/intelligence.js)
- analyzeProject: varrimento real (ficheiros por tipo, frameworks do package.json, ficheiros de entrada, comandos de teste via Quality Lab, README/AGENTS/Git). Resumo da analise e injetado no contexto das tarefas dos modos de trabalho (cache de 60s por projeto) e visivel ao utilizador em "Projeto: analise".
- Contexto de missao = contexto do projeto + modo + memoria relevante (Context Engine) + skills ativas + analise. Nada disto e um modelo proprio: e a mesma Muse da conta do utilizador, melhor informada.

## Autopilot 2.0 adaptativo
- Niveis reais de fluxo: Rapido (ate 4 etapas, 1 tentativa, sem revisao), Equilibrado (8, 2), Profundo (14, 2, com revisao independente), Maximo (20, 3, revisao + etapa visual assinalada). Controlam etapas/tentativas/revisao — nao fingem mudar o modelo.
- Planejamento dinamico: a primeira tarefa do plano e de PLANEAMENTO, executada pela Muse (sessao architect) com a analise do projeto; a resposta dela e interpretada (parsePlan: bloco JSON estruturado; recurso: lista numerada; sem estrutura: modelo de etapas classico, sempre DECLARADO como planSource no config do plano: 'claude-plan' ou 'modelo-reserva').
- Cada etapa guarda o seu criterio de aceitacao (coluna accept). Niveis com revisao acrescentam uma tarefa de revisao independente que deve terminar em APROVADO/REPROVADO: reprovacao cria correcao + re-revisao, com limite de ciclos (ao exceder, o plano pausa em vez de ciclar para sempre).
- Limite de duracao opcional (maxDurationMin) verificado na criacao de novos planos: planos a correr alem do limite sao pausados.
- A expansao e a reacao a revisao acontecem no ciclo de polling existente (teams-poll), sobre as mesmas sessoes reais e a mesma fila persistente do M5.

## Testes
N2: 17/17 novos. Suite total: 158/158 (regressao M2 dos modos legados incluida e verde).
## Limites honestos
- O parse do plano depende da Muse responder no formato pedido; o recurso esta declarado e nunca disfarçado.
- A analise de projeto e heuristica por ficheiros (profundidade 4), nao uma analise semantica do codigo.
