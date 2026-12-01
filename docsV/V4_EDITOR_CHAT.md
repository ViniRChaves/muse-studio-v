# V4 — Editor, explorador, painel inferior e chat

## Entregue
- **Separadores do editor profissionais**: alfinete SVG (o emoji 📌 saiu), ponto de "sujo" em CSS, aba ativa com a superfície do editor + linha de acento, inativas com o token de aba inativa; breadcrumbs existentes restilizados por tokens (segmentos clicáveis já revelavam pastas na árvore).
- **Explorador**: cabeçalho de vistas em maiúsculas discretas com sublinhado de acento (estilo VS Code), linhas compactas de 24 px, seleção/hover por tokens e **decorações Git reais**: o porcelain do `git status` passou a ser analisado (ramo verdadeiro a partir da linha `##`, mapa de alterações com aspas tratadas) — ficheiros modificados/novos/apagados ganham cor no nome + ponto, e a barra de status mostra `git: <ramo> · N alteração(ões)`. Atualização leve do estado a cada ciclo de 4 s (sem diff).
- **Painel inferior**: separadores por tokens e **novo separador Problemas** — lê os marcadores reais do Monaco de todos os modelos abertos, com selo de contagem (vermelho com erros), linha clicável que abre o ficheiro e salta para a posição, e resumo na barra de status. Alimentado pelos diagnósticos ao salvar.
- **Chat**: cabeçalho e mensagens por tokens — mensagens planas com divisórias (utilizador com fundo hover subtil), blocos de código com botão copiar já existente restilizado, compositor com foco em azul de foco, botão Enviar em acento; ícones do cabeçalho todos em SVG (estrela, lápis, pasta, expandir, lixeira) e favorito da sessão por classe.
- Barras de deslocamento finas e discretas em toda a aplicação.

## Verificação
- Suite: 352/352 (10 novos testes em tests/v4.js).
- Ao vivo na build de teste: marcador injetado via Monaco → selo "1" visível, 1 linha em Problemas, barra de status "1 erro(s) · 0 aviso(s)", separador abre o painel; breadcrumbs "Projetinho/index.html".
- Git: o Projetinho NÃO é um repositório (confirmado no disco) — ramo/decorações vazios é o comportamento correto (a versão antiga mostrava "git: repo" enganador). O formato porcelain foi confirmado contra um repositório real (## master + linhas XY).
- Capturas de píxeis continuam bloqueadas pela sessão do Windows em estado hidden; recaptura no V8.
