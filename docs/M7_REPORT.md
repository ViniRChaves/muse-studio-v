# NEXUS 4.0 — M7: Redesign, acessibilidade e desempenho (2026-11-30)

## Identidade e design system
- Logotipo original do texugo prateado em SVG no cabecalho; marca "4.0 NEXUS"; icones PNG originais gerados por codigo (tools/make-icon.js + core/png.js) em 6 tamanhos, sem assets de terceiros.
- Sistema de design documentado em docs/DESIGN_SYSTEM.md: tokens, 3 temas (dark/light/OLED) e 5 acentos — herdados da v3 e mantidos, agora documentados e verificados em teste.

## Acessibilidade
- :focus-visible global, alvos >= 26px, suporte a prefers-reduced-motion. Verificado em testes M7 sobre o CSS real.

## Adiamentos resolvidos
- Monaco: posicao do cursor e scroll (view state) guardados por projeto+ficheiro ao trocar de separador e restaurados ao reabrir (definicoes vs:<projeto>:<ficheiro>).
- Context Engine: indexacao automatica em segundo plano (45s apos o arranque e a cada 15 min, ate 3 projetos, definicao ctx_auto_index, padrao ligada).

## Desempenho medido (tools/perf.js, nesta maquina/WSL, fixture de 601 ficheiros)
- NEXUS listDir (1 nivel): ~5 ms (13 entradas). v3 listTree (varrimento total): ~4 ms (613 entradas).
  Leitura honesta: numa arvore pequena o varrimento total da v3 e tao rapido quanto um nivel; a vantagem do modelo preguicoso nao e velocidade bruta em arvores pequenas — e que a v3 PARAVA aos 900 itens e profundidade 5 (resultados incompletos em projetos grandes), enquanto o NEXUS devolve tudo, nivel a nivel, com custo bounded por interacao.
- Indexacao inicial de 601 ficheiros: ~450 ms; reindexacao sem alteracoes: ~5 ms (incremental por hash/mtime).
- Pesquisa FTS: ~1,3 ms. Pagina de historico (ultimas 100 de 5000 mensagens): ~0,6 ms — a v3 carregava apenas as PRIMEIRAS 300 mensagens e perdia as recentes.

## Evidencias
- Testes M7: 12/12 PASS. Total acumulado: 131/131.
- Capturas reais da interface para autocrítica visual ficam para o M8 (exigem a app empacotada a correr no Windows; do WSL nao consigo ver o render final — declarado, nao simulado).
