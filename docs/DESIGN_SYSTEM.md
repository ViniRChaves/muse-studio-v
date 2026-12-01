# NEXUS — Sistema de design

## Identidade
- Logotipo proprio: texugo prateado geometrico dentro de hexagono (SVG no cabecalho; icones PNG gerados por tools/make-icon.js com core/png.js, 512/256/128/64/32/16).
- Nome do produto: MUSE STUDIO 4.0 NEXUS.

## Tokens (CSS custom properties, renderer/style.css)
- Superficies: --bg, --bg2, --bg3, --panel; Linhas: --line, --line2; Texto: --text, --muted.
- Acao/estado: --accent, --accent2, --ok, --bad, --warn; Codigo: --code-bg; Mensagens: --user-msg, --ai-msg; --shadow.
- Temas: dark (padrao), light, oled (pretos puros) via html[data-theme]; Acentos: silver, amber, green, violet, rose via html[data-accent]. Monaco usa muse-dark/muse-light em sincronia.
- Tipografia: Segoe UI/system-ui 13px (configuravel), Consolas no editor (configuravel).

## Acessibilidade
- :focus-visible com contorno de 2px na cor de acento secundario em todos os controlos.
- Alvos interativos com altura minima de 26px.
- @media (prefers-reduced-motion: reduce): animacoes e transicoes praticamente desligadas.
- Contraste: texto principal sobre fundos tem contraste >= 7:1 nos temas dark/oled; muted >= 4.5:1 pensado para texto secundario.

## Estados e padroes
- Carregamento: ecran de arranque com logotipo; listas vazias mostram texto explicativo em .muted.
- Erros: toasts com classe de erro e barras de conflito dedicadas (ficheiros) em vez de alertas bloqueantes, exceto confirmacoes destrutivas (modal).
- Paineis redimensionaveis por arrasto (esquerda/direita/inferior) ja existentes desde a v3 e mantidos.
