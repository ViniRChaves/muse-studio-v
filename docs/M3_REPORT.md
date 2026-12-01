# NEXUS 4.0 — M3: Context Engine e Memoria Inteligente (2026-11-30)

## O que foi construido (core/context-engine.js)
- Indice FTS5 incremental: tabela file_index (hash/tamanho/mtime) + FTS5 (projeto, rel, conteudo). Reindexar sem alteracoes nao toca em nada; 1 ficheiro alterado = 1 atualizado; apagados sao removidos. Verificado por testes.
- Exclusoes por padrao: .env*, *.pem/*.key/*.p12/*.pfx, id_rsa/id_ed25519, ficheiros com 'credentials'/'.secret' no nome, binarios, >512 KB, e diretorios node_modules/.git/dist. Teste prova que o segredo de um .env nunca aparece em buscas.
- Memoria estruturada por projeto: tabela project_memory com tipos objetivo/decisao/convencao/problema/solucao/tarefa/diario/nota; CRUD completo via IPC; diario automatico opcional (definicao ctx_diary_auto, padrao ligado) regista cada tarefa concluida (pedido resumido + resultado) — apenas as 5 entradas mais recentes entram no contexto.
- AGENTS.md do projeto e incluido no contexto das tarefas.
- Montagem do contexto (buildTaskContext): AGENTS.md + memoria + excertos FTS5 relevantes para o pedido (bm25), com ORCAMENTO explicito de 12000 caracteres e contador de secoes omitidas. As estatisticas (memorias, ficheiros, caracteres) voltam no resultado do envio e a interface mostra-as ao utilizador.
- Integracao real: studio:chat-send anexa o pacote ao contexto da tarefa da ponte; nao e um painel decorativo.
- UI: comandos na paleta para indexar, registar decisao/nota, ver registos e apagar por ID; toast de contexto injetado apos cada envio.

## Evidencias
- Testes M3: 17/17 PASS. Total acumulado: 71/71 (26 v3 + 12 M1 + 16 M2 + 17 M3).
- Cenario I (aceitacao) provado em teste: decisao registada -> buildTaskContext de um pedido novo inclui a decisao, o AGENTS.md e o ficheiro relevante.

## Limites honestos
- Sem embeddings/modelos externos (por desenho): a relevancia e lexical (FTS5/bm25) com termos do pedido (>=3 chars, ate 8 termos).
- O indice atualiza quando o utilizador corre "indexar projeto" ou via IPC; indexacao automatica em segundo plano ao abrir o projeto fica para o M7 (desempenho) — por agora nao ha indexacao escondida nao solicitada.
- FTS5 confirmado no build better-sqlite3 usado nos testes; se um build futuro nao o trouxer, ensureTables degrada com fts:false e a busca devolve [] (registado nas estatisticas do indice).
