# Cenarios de aceitacao A–I — evidencias (M8, 2026-11-30)

Legenda: PROVADO = evidencia executavel/live recolhida; PARCIAL = nucleo provado, passo final depende de interacao humana no Windows.

- A (web dev ponta a ponta com captura/correcao/reteste): PARCIAL. Captura real do preview (core/visual + capturePage), envio da imagem a Muse pelo canal imageWsl (provado na v3 e integrado na paleta), Quality Lab para reteste. O ciclo completo com um projeto web novo fica como primeira sessao guiada do utilizador na app instalada; nao foi simulado.
- B (jogo 2D com sprites/animacao/audio): PARCIAL. Editor de pixel art com camadas/frames/spritesheet+JSON testado (M6); galeria anima spritesheets (v3); audio WebAudio e skill de jogo incluidas. A criacao de um jogo novo de ponta a ponta nao foi executada nesta entrega.
- C (multi-agente real e coordenado): PROVADO AO VIVO. Duas sessoes Muse independentes em paralelo via ponte oficial responderam ALFA e BETA em 8s (2026-12-01T02:22Z, tarefas task-mx42ns90-e95b77 e task-mx42ns9a-3fef77, chaves nexus-accept-c-a/b). Coordenador, dependencias e bloqueio por ficheiro: testes M5 (20/20).
- D (recuperacao apos interrupcao): PROVADO ao nivel do nucleo (M5: tarefas em execucao retomadas por bridge_task_id, nunca reenviadas; M2: separadores/texto nao guardado restaurados). Interromper a UI empacotada a meio de uma tarefa real e retomar fica como verificacao manual assistida.
- E (edicao simultanea sem perda silenciosa): PROVADO (M1: conflito por hash SHA-256 sem sobrescrever + barra de conflito; bloqueio por ficheiro entre agentes, M5).
- F (seguranca): PROVADO ao nivel do nucleo (M2: guardian rejeita raizes nao registadas e URLs nao-HTTP; jail de ficheiros; segredos fora do indice, M3). Testes destrutivos em ambiente descartavel alem destes nao foram executados.
- G (projeto grande): PROVADO (M7/perf: fixture de 601 ficheiros — explorador por niveis sem tetos, indexacao incremental ~5ms sem alteracoes, pesquisa ~1,3ms; a v3 parava aos 900 itens).
- H (prompts grandes sem truncagem): PROVADO (M1: prompt de 50 000 caracteres intacto na inbox da ponte; limite explicito de 120 000 com erro visivel).
- I (memoria recuperada em nova sessao): PROVADO (M3: decisao registada surge no contexto de uma tarefa nova, com AGENTS.md e ficheiro relevante).

Validacao da app empacotada (CDP, 2026-11-30): a build instalada arrancou de %LOCALAPPDATA%\Programs\Muse Studio Nexus com titulo "MUSE STUDIO 4.0 NEXUS", ponte de IPC presente (window.studio), e carregou os projetos reais do utilizador (projeto-demo, Projetinho) a partir dos dados preservados da v3. Captura de ecra real: docs/screenshots/packaged-boot.png (1484x881).
