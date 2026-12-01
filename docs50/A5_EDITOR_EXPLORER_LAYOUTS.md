# 5.0 — A5: Editor 3.0, Explorador 3.0 e Layouts (2026-12-01)

## Partida honesta
A auditoria encontrou mais base do que o plano supunha: editor dividido com segundo Monaco ja existia (com guardar proprio), tal como multi-selecao na arvore, copiar/recortar/colar, duplicar, arrastar (inicio) e exclusao em lote para a Lixeira. O A5 completou as lacunas reais em vez de reimplementar.

## Editor 3.0
- Breadcrumbs do ficheiro ativo (projeto > pastas > ficheiro; clicar numa pasta expande-a na arvore).
- Estrutura (outline): funcoes/classes detetadas por padroes por linguagem (JS/TS, Python, GDScript, C#), com salto para a linha no Monaco.
- Abas: menu de contexto proprio (fixar/desafixar com persistencia por projeto, fechar, fechar outras, fechar todas — as fixadas resistem), restaurar aba fechada (pilha persistida + Ctrl+Shift+T).
- Acoes de contexto no Monaco (menu do botao direito): Explicar, Corrigir, Refatorar, Criar testes, Documentar e Rever seguranca — enviam a selecao real para a sessao Muse.
- Zoom do editor: Ctrl+= / Ctrl+- / Ctrl+0, persistido.
- Correcao de interacao: apagar/renomear um ficheiro fecha a sua aba mesmo se fixada (force interno).

## Explorador 3.0
- Largar ficheiros sobre pastas da arvore move-os (com confirmacao visual de alvo).
- Ordenar por nome ou por tipo (pastas primeiro), mostrar/ocultar ficheiros ocultos, e "Revelar ativo" (expande os pais e foca a linha do ficheiro aberto).

## Layouts
- 8 presets reais (desenvolvimento, chat, game, preview, pesquisa, gestao, agentes, foco) que aplicam modo + larguras/alturas + recolher a barra lateral — via menu Exibir e paleta.
- Layout personalizado: guardar o atual com nome (settings), aplicar pela paleta.
- Persistencia por projeto: a geometria guarda-se automaticamente (arrastar divisores e ao sair para a Home) e reaplica-se ao abrir o projeto.
- Nota: alguns pontos de entrada antigos (botao Inicio do A1) chamam a funcao original de goHome; a guarda automatica por arrasto cobre a persistencia na pratica.

## Verificacao
- Suite: 277 PASS, 0 FAIL (267 + A5: 10), exit 0.
- CDP na app real: breadcrumbs "A-gestao/app.js"; Estrutura detetou 14 simbolos reais em app.js; layout foco aplicou (modo foco + barra recolhida) e desenvolvimento restaurou; aba fixada renderizada com marcador.
