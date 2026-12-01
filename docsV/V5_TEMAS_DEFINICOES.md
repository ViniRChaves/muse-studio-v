# V5 — Temas completos, definições estilo VS Code e personalização de layout

## Entregue
- **Identidade aplicada a TODA a aplicação**: as variáveis legadas (--bg/--panel/--line/--text/--accent…) foram realinhadas à paleta Studio V (grafite/carvão/platina/Studio Blue). Até aqui só as áreas novas usavam os tokens; o resto da app ainda vivia na paleta antiga azul-violeta. Agora os 5 temas cobrem tudo: Studio Dark, Studio Light, Studio Midnight (azul subtil), Studio OLED (preto puro) e Studio Custom (base escura + cor personalizada).
- **Monaco** com temas próprios por tema (muse-dark #1F1F1F, muse-light #FFFFFF, muse-midnight #191D27, muse-oled #000000) via mapa único MONACO_THEMES; o botão de tema percorre os 5.
- **Tema Custom real**: seletor de cor nas definições grava accent_hex e aplica --accent/--accent2/--focus inline; botão Repor limpa.
- **Definições estilo VS Code**: navegação por categorias à esquerda (Todas, Aparência, Editor, Agente, Geral, Atalhos, Notificações, Dados) que filtra os fieldsets; a pesquisa existente repõe a vista "Todas"; caixa mais larga (1020 px) com grelha nav+conteúdo e controlos normalizados por tokens. Todos os campos e IDs anteriores preservados (incl. exportar/importar/repor definições, que já existiam).
- **Personalização de layout**: escala da interface (90–120%, via zoom), densidade confortável/compacta (linhas da árvore, separadores, mensagens, projetos) e posição do chat (direita/esquerda por ordem flexível) — tudo persistido em definições e aplicado no arranque via applyTheme.

## Verificação
- Suite: 362/362 (10 novos testes em tests/v5.js).
- Ao vivo na build de teste: nav filtra exatamente a categoria escolhida; os 5 temas alternam com paletas computadas corretas (dark #181818/#1F1F1F · light #F3F3F3/#FFF · midnight #12141C/#191D27 · oled #000 · custom base dark); cor personalizada #E11D63 refletida em --accent; zoom 1.1, densidade compacta e chat à esquerda aplicados.
- **Estado do utilizador preservado**: a verificação correu sobre a mesma base de dados; no fim repus tema/utilização para os valores dele e confirmei na BD: theme=light (a preferência dele), uiscale=100, density=confortavel, chatside=direita, accent_hex vazio, accent=rose intacto.
- Capturas de píxeis continuam pendentes (sessão do Windows hidden) — recaptura no V8.
