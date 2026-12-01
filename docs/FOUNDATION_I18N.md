# FOUNDATION — Idioma da interface (i18n) (2026-12-01)

## Pedido
Opcao de idioma nas Definicoes (PT-BR / EN / ES), sem traduzir IDs persistidos.

## Implementacao
- `renderer/i18n.js`: camada de traducao com a lingua-fonte pt-BR (as chaves sao os textos originais). Dicionarios EN e ES com **o mesmo conjunto de chaves** (~230): todos os rotulos dos 9 menus e respetivos itens (89), Definicoes (navegacao, grupos, rotulos, opcoes), paineis inferiores, Home e chrome principal.
- Mecanismos: (1) `t()` aplicado na renderizacao dos menus (`buildMenus`); (2) varredor de DOM que traduz nos de texto e atributos `placeholder`/`title` por correspondencia exata, guardando o original para restaurar ao voltar a pt-BR; (3) `MutationObserver` (so com lingua != pt-BR) que traduz conteudo renderizado depois da mudanca.
- Zonas protegidas nunca traduzidas: editor Monaco, xterm, coluna do chat, separadores de ficheiros, paleta, notificacoes e saida do terminal — conteudo do utilizador e dados, nao chrome.
- A escolha persiste na definicao `lang` (nova; omissao pt-BR) e aplica-se no arranque. O seletor nas Definicoes (Geral > Idioma) tem as tres opcoes ativas.
- **IDs persistidos intocados**: gatilho `ficheiro-alterado`, atalho `ficheiros`, valores de opcoes e chaves de definicoes nao passam pela traducao (ha teste automatico disto).

## Cobertura honesta
Traduzidos: menus completos, Definicoes, paineis e chrome principal. Ainda em pt-BR nesta fase: textos longos de ajuda/explicacao, mensagens dinamicas geradas em execucao (toasts e relatorios) e o conteudo dos hubs renderizado por funcoes especificas fora do varredor. A arquitetura (dicionario por texto-fonte) permite alargar a cobertura adicionando chaves, sem tocar na logica.

## Verificacao
- Suite `tests/f6.js` (12 casos): completude (89/89 rotulos de menu em EN e ES), zero chaves inventadas, IDs fora dos dicionarios, ligacao nas Definicoes.
- Ao vivo (build de teste, Electron 45): menu Arquivo→File→Archivo→Arquivo; Definicoes Configurações→Settings→Configuración; `document.lang` acompanha; escolha persistida e reposta em pt-BR no fim da prova.
