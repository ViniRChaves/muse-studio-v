# NEXUS 4.0 — M6: Visual Intelligence, Game Studio 2.0, Quality Lab (2026-11-30)

## Visual Intelligence
- Captura real do preview: studio:visual-capture usa capturePage() sobre o webview do preview e guarda o PNG dentro do projeto (.nexus/captures/) com indice de metadados (dimensoes via IHDR, tamanho, SHA-256, URL, nota, data) — core/visual.js + core/png.js proprios.
- Consola do preview: mensagens console-message do webview sao reenviadas para o painel de logs da interface (preview:console).
- Fluxo de analise: comando na paleta "capturar e enviar a Muse para analise" usa o canal de imagem que a ponte ja suporta (imageWsl, o mesmo das tarefas com imagem da v3) com um pedido de analise visual e correcao — ciclo capturar->analisar->corrigir fica disponivel; o reteste e uma nova captura comparavel no historico.
- Comparacao de capturas: igualdade por hash e dimensoes. LIMITACAO DECLARADA: sem descodificador PNG completo nao ha diff por pixel; a API devolve pixelDiff:null com a nota em vez de simular.

## Game Studio 2.0 (editor de pixel art)
- 2 camadas com composicao (desenho e exportacao achatam por ordem), camada ativa selecionavel.
- Ferramenta de preenchimento (flood fill), desfazer/refazer com historico de 60 passos por sessao do editor.
- Frames: adicionar frames (composicao atual) e exportar spritesheet horizontal PNG + metadados JSON (frameWidth/Height, frames, fps, layout) utilizavel diretamente pelo codigo do jogo e animavel na galeria existente.
- Guardar PNG achata as camadas. A pre-visualizacao de animacao de spritesheets da v3 mantem-se.

## Quality Lab (core/quality.js)
- Deteccao de comandos: package.json (test/build), marcadores Python/pytest, tests/run.js.
- Execucao registada: comando corre na pasta do projeto (timeout 300s), saida analisada (formatos Nexus RESULTADO, Jest, pytest, Mocha; formato desconhecido = contagens null, nada inventado), gravada em quality_runs com duracao e resumo.
- Historico com deteccao de REGRESSAO: execucao falhada cujo comando tinha passado na execucao anterior e assinalada.
- Comandos na paleta: executar testes, ver historico/regressoes. Enviar falhas a Muse usa o chat normal com o resumo da execucao (fluxo do utilizador, sem automacao escondida).

## Evidencias
- Testes M6: 14/14 PASS (PNG/IHDR, deteccao, 4 formatos de parse, historico+regressao, capturas/comparacao/limites declarados).
- Total acumulado: 119/119 (26+12+16+17+14+20+14).
- A captura real via capturePage e a analise pela Muse serao exercitadas no cenario A do M8 (empacotado); o nucleo esta testado e a integracao usa canais ja provados na v3.
