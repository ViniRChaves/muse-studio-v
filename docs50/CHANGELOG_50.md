# MUSE STUDIO 5.0 ASCENSION — Changelog (sobre a 4.1)

## Novos sistemas
- Barra de menus completa (8 menus) e Home 2.0 com favoritos, etiquetas, arquivo, pesquisa, ordenacao e painel global de tarefas; miniaturas reais dos projetos.
- Workspace Manager e Project Creator: 10 modelos reais, duplicar, importar Git, excluir para a Lixeira com verificacoes antes de fechar.
- Export Center (ZIP sem segredos com manifesto SHA-256, assets, conversas em 4 formatos) e Build & Release (5 tipos detetados, artefactos validados, historico).
- Chat 3.0: pastas de sessoes, comandos /, sugestoes, ecra inteiro. Global Task Center e Long Task Engine (etapas sequenciais com resumo, tentativas e recuperacao apos reinicio).
- Editor/Explorador 3.0: breadcrumbs, estrutura, abas fixadas e restauraveis, acoes de selecao para a Muse, zoom, arrastar-e-soltar, ordenacao, ocultos, 8 layouts + layouts personalizados por projeto.
- Centro de Notificacoes com fontes reais (tarefas longas, builds, exportacoes) e notificacoes do Windows.
- Definicoes 2.0: pesquisa, atalhos remapeaveis, exportar/importar/repor definicoes, limpar dados do projeto.
- Extension Manager (instalar/exportar/remover skills em ZIP com verificacao) e Skill Factory (criar skills com validacao, ou pedir a Muse que as escreva). Papeis de equipa editaveis na interface.
- Game Studio 4.0: saude do projeto (motor, assets, avisos) e exportar build jogavel.
- Diagnostics Center (saude agregada sem segredos + relatorio) e Time Machine (checkpoints + Git + builds + exportacoes numa linha do tempo restauravel).
- Onboarding interativo de 6 passos com destaque dos elementos reais.

## Correcoes e qualidade
- Cabecalho: os menus Exportar e Ajuda ficavam cortados a 1484px — corrigido e medido.
- Long Task Engine: o motor procurava o estado das tarefas pelo campo errado (id vs taskId) e podia reenviar etapas — corrigido com leitura direta do estado.
- Watcher da ponte: timeouts acima de 600 s eram passados ao CLI e matavam tarefas — clamp aplicado (herdado da 4.1, re-verificado).
- Pacote: 245 MB (menos ~39 MB: locales do Chromium aparados para en-US/pt-BR).

## Numeros
- Suite de testes: 314/314 (224 da 4.1 + 90 novos da 5.0).
- Aceitacao sobre a versao instalada: 10/10 cenarios (arranque a frio 1,6 s ate a ponte de depuracao responder; chat real com nonce; tarefa longa 2/2).
