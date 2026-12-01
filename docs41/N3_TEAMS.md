# NEXUS 4.1 — N3: Agent Teams 2.0 e isolamento (2026-11-30)

## Papeis: 13 (eram 9)
Novos: Orchestrator, Frontend Engineer, Backend Engineer, Asset Creator — com instrucoes proprias. QA vira "QA Engineer" e Security "Security Engineer" (nomes; ids estaveis). Todos continuam a ser sessoes Muse reais distintas (proj-<id>-role-<papel>).

## Instrucoes editaveis para todos
Antes, papeis incluidos nao podiam ser alterados. Agora qualquer papel (incluido ou personalizado) aceita instrucoes personalizadas guardadas como override — a lista mostra cada papel uma so vez, com a versao efetiva. Validado por teste (override aplica-se sem duplicar).

## Contribuicoes e reatribuicao
- teamReport: por papel — total, concluidas, erros, em execucao e tempo medio observado (de timestamps reais das tarefas).
- reassignTask: tarefas pendentes/com erro podem mudar de papel; em execucao nao (cancela primeiro); papel inexistente rejeitado.

## Worktrees Git — isolamento real, com investigacao feita a serio
Implementado (core/worktrees.js): cada tarefa despachada pode trabalhar numa worktree propria (.nexus-worktrees/task-<id>, branch nexus-task-<id>), ativavel pela definicao teams_worktrees. A sessao da tarefa recebe o caminho da worktree como pasta do projeto. Integracao por merge --no-ff explicito (comando proprio); em conflito, o merge e abortado, a branch fica preservada e a razao e relatada — nada e forcado.
Prova (teste N3 com repositorio Git real temporario): criar worktree, escrever e commitar dentro dela, integrar por merge (ficheiro aparece na arvore principal), remover com limpeza. Projeto sem Git: devolve razao declarada e o fluxo segue sem isolamento — nunca simulado.
Nota de desenho: o despacho manteve-se sincrono (a suite M5 depende disso); as worktrees sao pre-criadas no handler antes do despacho.

## Testes
N3: 10/10. Suite total: 168/168. Nota: duas assercoes da suite M5 contavam exatamente 9/10 papeis; foram atualizadas para 13/14 porque a especificacao 4.1 EXIGE os novos papeis — alteracao registada aqui, nao silenciosa.
