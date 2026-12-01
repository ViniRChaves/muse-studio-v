# NEXUS 4.0 — M2: Arquitetura, Terminal, Editor e Explorador (2026-11-30)

## Arquitetura modular
- core/guardian.js: validador de raizes registadas + URLs (extraido de main.js, testavel isolado). main.js usa makeRootValidator.
- core/context.js: MODOS e construcao do contexto da tarefa como modulo puro (fonte unica; main.js delega). winToWsl testado.
- core/term.js reescrito como gestor de sessoes; core/bridge, files, checkpoints, db permanecem modulos por dominio.

## Terminal profissional (persistente)
- Sessoes reais de shell por separador (cmd/PowerShell no Windows, bash no Linux) com cwd e ambiente persistentes, saida em tempo real via IPC (term:data), multiplas sessoes, fechar por duplo clique, Ctrl+C (SIGINT no Unix; no Windows a sessao reinicia na mesma pasta — sem SIGINT por pipe).
- Testado: cd lembrado entre comandos (pwd na subpasta), comandos sequenciais, sleep interrompido por SIGINT e sessao continua viva, listagem e fecho de sessoes.
- LIMITACAO HONESTA: sem PTY (node-pty exigiria rebuild nativo para o ABI do Electron 33 e espaco em C: que nao existe). TUIs de ecra inteiro (vim/top) nao funcionam; comandos de linha, REPLs e servidores funcionam. A interface continua linha-a-linha com historico por sessao; xterm.js fica como evolucao registada no roadmap, nao simulada.

## Explorador lazy
- files.listDir: um nivel de cada vez, sem profundidade maxima nem teto global de itens; jail realpath mantido (testado).
- Renderer: arvore carrega a raiz e expande pastas a pedido (toggle com memoria de expansao dentro da sessao), em vez de materializar a arvore inteira. Listagens auxiliares (@mencoes, galeria, paleta) operam sobre os itens ja carregados; a pesquisa em todo o projeto continua a ser a pesquisa do lado do servidor (studio:search).

## Editor
- Separadores abertos e separador ativo persistem por projeto (settings tabs:<id>) e sao restaurados ao reabrir o projeto.
- Recuperacao de nao guardados: alteracoes sao persistidas com debounce (unsaved:<id>:<rel>) mesmo sem autosave; ao reabrir o ficheiro, o texto nao guardado e restaurado como dirty com aviso. Gravar limpa o registo.
- Conflito por hash do M1 permanece o mecanismo de protecao contra sobrescrita externa.

## Evidencias
- npm test completo: v3 26/26, M1 12/12, M2 16/16 = 54/54 PASS (Node 22, WSL).
- M2 cobre: guardian (registada vs nao registada, file:// bloqueado), contexto (modos, instrucoes, conversao WSL), listDir (niveis/depth/jail), terminal persistente (cd, streaming, SIGINT, ciclo de vida).

## Limites
- A migracao total do IPC para IDs de projeto (sem caminhos no renderer) continua registada: o Guardian valida os caminhos contra o registo, mas a API mantem a forma v3 por compatibilidade.
- Restauracao de cursor do Monaco entre sessoes: nao implementada (view states vivem em memoria); registado para M7.
