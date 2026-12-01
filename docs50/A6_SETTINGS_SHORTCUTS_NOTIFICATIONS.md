# 5.0 — A6: Settings 2.0, atalhos remapeaveis e Centro de Notificacoes (2026-12-01)

## Centro de Notificacoes (novo)
- Tabela notifications persistida; sino no cabecalho com contador de nao lidas; painel com historico, marcar como lidas ao abrir e limpar tudo.
- Fontes reais ligadas: conclusao/bloqueio de tarefas longas (processo principal — tambem dispara notificacao do Windows), exportacoes ZIP e builds (renderer), e botao de teste nas definicoes.
- API interna notifyUser(kind, title, body, projectId) para as proximas superficies registarem eventos sem duplicar logica.

## Settings 2.0 (sobre o modal existente)
- Pesquisa de definicoes que filtra secoes e campos ao escrever.
- Exportar definicoes em JSON (tema, editor, agente, instrucoes personalizadas, layouts personalizados, atalhos) e importar de volta com aplicacao imediata.
- Repor padroes com confirmacao (projetos e ficheiros intocados).
- Secao do projeto atual: nome/caminho e "Limpar dados guardados" — apaga por prefixo abas, fixadas, rascunhos, layout e estado visual SO daquele projeto (ficheiros nunca tocados); metodo deleteSettingsByPrefix novo na BD.

## Atalhos remapeaveis
- Mapa SC com padroes: paleta Ctrl+K, centro Ctrl+J, ficheiros Ctrl+P, tarefas Ctrl+Shift+A, exportar Ctrl+Shift+E. Captura real de combinacao (botao "Gravar novo…" + proxima combinacao premida), persistido em settings; repor padroes disponivel.
- O handler global passou a consultar o mapa (scMatches). Atualizacao registada: o teste N8 (4.1) verificava a forma literal antiga do handler Ctrl+J; a assercao foi atualizada para o novo mecanismo, mantendo o comportamento (Ctrl+J continua o padrao).

## Verificacao
- Suite: 287 PASS, 0 FAIL (277 + A6: 10), exit 0 — lida ate ao fim apos corrigir a paragem em cadeia que o FAIL do N8 causava.
- CDP na app real: notificacao de prova persistiu (1 nao lida), sino mostrou 1, painel abriu com o item e marcou como lida (0); combinacoes ctrl+shift+a e ctrl+k correspondem as acoes certas; pesquisa "atalho" nas definicoes filtrou para exatamente 1 secao visivel.
