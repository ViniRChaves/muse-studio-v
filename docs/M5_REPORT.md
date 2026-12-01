# NEXUS 4.0 — M5: Agent Teams e Autopilot (2026-11-30)

## Agent Teams (core/teams.js)
- 9 papeis incluidos (Architect, Developer, Designer, Game Developer, Art Director, QA, Security Reviewer, Researcher, Release Engineer) + papeis personalizados persistidos.
- REALIDADE DAS SESSOES: cada papel usa uma sessao Muse distinta na ponte (chave proj-<id>-role-<papel>), com as instrucoes do papel e o Context Engine no contexto. Uma tarefa so esta "em execucao" com um bridge_task_id real; respostas sao gravadas na sessao do papel e no quadro.
- Quadro de tarefas: dependencias (depends_on), prioridades, ficheiros declarados, tentativas, resultados.
- Coordenador (teams-dispatch): despacha tarefas prontas ate ao limite de paralelismo (definicao teams_max_parallel, padrao 2), respeitando dependencias e BLOQUEIO POR FICHEIRO — duas tarefas que declaram o mesmo ficheiro nunca correm em paralelo (verificado em teste, incluindo dentro do mesmo ciclo de despacho).
- Poll de conclusoes integrado no ciclo de polling da interface; ao concluir, o coordenador volta a despachar o que ficou pronto.

## Autopilot
- createPlan gera 10 etapas em cadeia (Especificacao -> Plano -> Arquitetura -> Assets -> Implementacao -> Testes -> Revisao -> Correcao -> Refinamento -> Empacotamento) com papeis atribuidos e maxAttempts configuravel (padrao 2: uma falha repoe a etapa como pendente uma vez; a segunda marca erro).
- Estados do plano: a_correr/pausado/cancelado/concluido (conclusao automatica quando todas as etapas concluem). Plano ativo duplicado no mesmo projeto e rejeitado sem force.
- Recuperacao: tarefas em execucao sao identificadas pelo bridge_task_id (recoverRunning) e NUNCA reenviadas; o poll retoma a espera pela resposta original. Testado.
- Pausa impede novos despachos do plano (testado); cancelar tarefas individuais suportado.

## Evidencias
- Testes M5: 20/20 PASS com um despachante simulado contra a mesma interface da ponte (a integracao real usa bridge.sendTask/getReply, o mesmo caminho do chat, ja provado ao vivo na v3 e sera re-provado no cenario C do M8).
- Total acumulado: 105/105.

## Limites honestos
- O bloqueio por ficheiro depende dos ficheiros DECLARADOS na tarefa; a Muse pode tocar noutros ficheiros dentro da pasta do projeto — mitigacao existente: checkpoint automatico antes de tarefas de chat e o diario. Worktrees Git por agente ficam como evolucao registada (o disco C: nao comporta copias multiplas de projetos grandes).
- Cancelar uma tarefa em execucao marca-a cancelada no Studio e usa o mecanismo cancel/ da ponte; nao garante interromper ferramentas remotas ja em execucao (limite do SDK, ja documentado).
- Orcamento de tokens: nao medido pelo SDK — nao e apresentado.

## Errata (transparencia, mesma noite)
Durante a repeticao da suite completa, o teste do terminal "SIGINT interrompe sleep" falhou 1 vez em ~6 execucoes (era intermitente). Investigacao: (1) SIGINT so ao bash nao acorda um filho em primeiro plano sem terminal; (2) SIGINT ao grupo de processos mata tambem o bash nao-interativo (ele propaga o sinal e sai), destruindo a sessao. Correcao final em core/term.js: o interrupt envia SIGINT apenas aos processos FILHOS da sessao (pgrep -P), preservando o shell, o cwd e a sessao; fechar a sessao termina filhos e shell. Apos a correcao: M2 16/16 em 3 execucoes seguidas e a suite completa verde em 2 voltas consecutivas. Um commit intermedio (9b40721) descreveu a tentativa do grupo de processos como solucao — estava errado e fica supersedado por esta errata e pelo commit seguinte.
