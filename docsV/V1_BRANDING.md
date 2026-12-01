# V1 — Branding e Design System

## Conceitos do símbolo (branding/concepts/, folha de comparação renderizada e inspecionada)
- **A — V contínuo + cunha azul** (refinamento do conceito enviado pelo utilizador): silhueta única e forte; legível a 16 px nos dois fundos; a cunha azul é distintiva e própria.
- **B — duas barras, vértice aberto**: as barras lêem-se como fitas separadas e cruzam mal no vértice; a 16–24 px degrada-se. Rejeitado.
- **C — V em contentor squircle**: bom como tratamento de ícone de aplicação, não como símbolo autónomo (a 16 px o contentor domina). Adotado como app-icon do conceito vencedor.

## Decisão
**Conceito A**, pelas razões acima: melhor legibilidade em tamanhos pequenos, silhueta reconhecível sem texto, continuidade com o conceito do utilizador, e versatilidade (isolado, em contentor, monocromático, claro/escuro).

## Entregues
- Kit completo em branding/final/ (9 SVG, 16 PNG, 2 ICO multi-resolução) + branding/BRAND.md.
- Fonte única de versão: package.json 6.0.0 + src/core/brand.js (nome, compacto, slogan, título). O "name" do pacote e a pasta de dados NÃO foram tocados.
- Fundação do Design System: src/renderer/tokens.css (5 temas por tokens semânticos) + docsV/DESIGN_SYSTEM.md.
- Contrato atualizado: teste n8 passa a esperar a versão 6.0.0 (nova geração).
