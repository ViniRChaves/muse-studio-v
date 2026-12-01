# 5.0 — A4: Chat 3.0, Global Task Center e Long Task Engine (2026-12-01)

## Long Task Engine (core/longtasks.js)
Trabalhos extensos divididos em etapas legitimas: cada etapa e um turno normal (<=590 s) na MESMA sessao Muse do projeto (continuidade real de conversa, nao um truque sobre o limite). O motor corre no processo principal (tick de 20 s):
- Estados por etapa: pendente -> em_curso -> feita/bloqueada; progresso, resumo acumulado (resultados das etapas anteriores entram no prompt da seguinte) e tentativas persistidos em long_tasks (BD aditiva).
- Regra central: etapa em execucao na ponte NUNCA e reenviada — o motor le o estado real antes de decidir; perda de comunicacao != falha.
- Erro terminal: a etapa volta a pendente ate max_attempts; esgotado, a tarefa fica bloqueada para decisao do utilizador (retomar/pausar/cancelar no Centro de Tarefas; cancelar chama bridge.cancelTask).
- Eventos registados como mensagens na sessao (envio, resposta, conclusao, bloqueio) — o chat mostra o trabalho a acontecer.

## Bug real encontrado na prova ao vivo (e correcao)
A primeira prova real nao avancava: o motor procurava o estado em tasksHistory por t.id, mas os ficheiros de estado da ponte usam taskId — nunca encontrava, tratava a etapa como perdida e reenviava (a deduplicacao da ponte conteve o dano). Correcao: usar bridge.taskStatus(taskId) (leitura direta) com fallback por taskId; o teste A4 passou a usar o formato real (taskId). Prova repetida: tarefa nova concluiu 2/2 etapas e a tarefa ORIGINAL, deixada em estado inconsistente pela versao com o bug, foi RECUPERADA pelo motor corrigido e tambem concluiu 2/2. O ficheiro de prova tinha exatamente as duas linhas das duas etapas (removido no fim).

## Global Task Center
Overlay com: tarefas longas (criar com etapas por linha e tentativas, progresso, pausar/retomar/cancelar, abrir projeto), e TODAS as tarefas da ponte de todos os projetos com pesquisa e filtro por estado, atualizacao automatica de 12 s e salto para o projeto. Entradas: menu Agentes e paleta.

## Chat 3.0 (sobre a base existente, que ja tinha pesquisa no historico e rascunhos)
- Pastas de sessoes: coluna aditiva folder, agrupamento visual na lista e botao de mover.
- Sugestoes de arranque em conversas vazias (5 prompts uteis, clicaveis para o composer).
- Comandos com / no composer: /checkpoint, /testes, /exportar, /tarefas (acoes reais) e /resumo, /revisao (prompts reais).
- Chat em tela inteira (oculta paines laterais/inferior).
- Sem streaming/modelo/metricas inventados — a integracao nao os fornece.

## Verificacao
- Suite: 267 PASS, 0 FAIL (256 + A4: 11), exit 0.
- Prova real de ponta a ponta descrita acima (2 tarefas longas concluidas na ponte real; ficheiro verificado linha a linha).
