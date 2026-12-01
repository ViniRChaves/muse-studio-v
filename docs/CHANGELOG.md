# Changelog — MUSE STUDIO

## 4.0.0 NEXUS (2026-11-30)
- M1 Seguranca/estabilidade: fim do corte silencioso de prompts (limite explicito 120k), timeout configuravel, ponte atomica com deduplicacao, checkpoints honestos ate 256MB com registo de excluidos, historico paginado (ultimas mensagens), IPC validado contra projetos registados, escrita com deteccao de conflitos por hash, distro WSL configuravel, testes reproduziveis com lockfile.
- M2 Arquitetura: guardian/contexto extraidos e testaveis; terminal persistente multi-sessao; explorador preguicoso sem tetos; separadores e texto nao guardado restaurados por projeto.
- M3 Context Engine: indice FTS5 incremental (segredos nunca indexados), memoria estruturada do projeto, diario automatico, contexto com orcamento explicito injetado nas tarefas.
- M4 Skill Engine: 16 skills, 4 scripts reais executaveis, historico, instalacao de skills proprias.
- M5 Agent Teams + Autopilot: papeis como sessoes reais, coordenador com bloqueio por ficheiro, planos de 10 etapas, recuperacao sem reenvio.
- M6 Visual Intelligence (capturas reais, consola do preview, analise pela Muse), Game Studio 2.0 (camadas, flood fill, undo/redo, spritesheets+JSON), Quality Lab (execucao registada, regressoes).
- M7 Identidade NEXUS (logotipo e icones proprios gerados por codigo), sistema de design documentado, acessibilidade, view state do Monaco, indexacao automatica, medicoes de desempenho publicadas.
- M8 Build reproduzivel num so comando, instalador proprio, versao portatil, validacao CDP da app empacotada, cenario C ao vivo com duas sessoes reais.
- Correcao registada: SIGINT do terminal intermitente resolvido enviando o sinal apenas aos filhos da sessao (errata no M5_REPORT).

## 3.0.0 (2026-11-30)
Versao anterior (preservada em backup com hashes verificados; rollback = executar a v3 instalada).
