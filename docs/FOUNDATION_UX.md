# FOUNDATION — Auditoria UX/Design (2026-12-01)

## Método
- Contraste calculado por luminância relativa (WCAG 2.x) sobre `renderer/tokens.css`, para os 4 temas × 5 acentos, texto principal e acento-usado-como-texto.
- Screenshots reais da build de teste (CDP, 1728×1024): Home e Configurações, convertidos e inspecionados.
- Alegações visuais verificadas por medição DOM (getBoundingClientRect/scrollHeight) antes de qualquer correção.

## Achados e correções
1. **Contraste do acento como texto (real, corrigido).** fg/bg era AAA em todos os temas (11.06–14.85), mas o acento usado como texto/links ficava abaixo de AA (4.5) em várias combinações: light base ≈4.36; presets no tema claro: âmbar 2.92, verde 3.17, violeta 3.88, rosa 4.22 (combinação do próprio utilizador: claro+rosa); no escuro: violeta 4.23, rosa 3.89.
   Correção em `tokens.css`: tema claro — accent/focus/link/info → #2F5FB8 (hover #29529E) e overrides por preset (âmbar #A35B05, verde #157347, violeta #6D3BD1, rosa #BE1256); base — violeta #9D74F7, rosa #F0528C. Resultado medido: todas as 20 combinações tema×acento ≥ 4.5 (intervalo final 4.67–7.37); fg/bg ≥ 7 em todos os temas.
2. **Alinhamento das linhas de checkbox nas Configurações (real, corrigido).** `.set-grid label` usa `justify-content: space-between` (correto para selects), o que empurrava o texto das linhas de checkbox para longe da caixa. Correção em `style.css`: `.set-grid label:has(> input[type="checkbox"]) { justify-content: flex-start; }`. Prova ao vivo (build de teste via CDP): distância checkbox→texto = 17 px (antes ~200 px).
3. **Suspeitas refutadas por medição (sem correção).** No JPEG comprimido, o herói da Home parecia ter título/slogan sobrepostos e cabeçalhos cortados. Medição DOM: h1 bottom=136, slogan top=138 (sem sobreposição); scrollHeight == clientHeight em todos os cabeçalhos (sem corte); `.wsub` com 2 linhas e altura íntegra. Era artefacto da compressão JPEG a 46%.
4. **Tema observado:** a instância de teste partilha a base real; o tema em vigor é oled/violeta por escolha do próprio utilizador (não é defeito).

## Guarda permanente
`src/tests/f7.js` (26 testes): recalcula o contraste de tokens.css em cada execução da suíte (fg/bg ≥ 7; acento ≥ 4.5 em todos os temas/presets), verifica a regra de alinhamento dos checkboxes e a presença de `:focus-visible`. Suíte total após esta fase: **517 PASS, 0 FAIL**.

## Limites honestos
- A auditoria visual cobriu Home e Configurações em capturas reais; outras vistas foram verificadas por DOM/estilos computados ao longo das fases anteriores, não por captura de píxeis nesta fase.
- Contraste de texto sobre imagens/gradientes decorativos não se aplica (a interface não coloca texto sobre imagens).
