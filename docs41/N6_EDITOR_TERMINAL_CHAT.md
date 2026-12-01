# NEXUS 4.1 — N6: Editor, terminal, chat e Command Center (2026-12-01)

## Editor
- Diagnosticos reais (core/diagnostics.js): JS/JSX compilado com vm.Script (sem executar) — erros de sintaxe com linha; JSON com posicao (quando a V8 nao da posicao, estima-a pelo token ofensor, assinalado no codigo como recurso). Marcadores vermelhos no Monaco ao guardar + comando de diagnostico na paleta. Outros tipos: sem diagnostico local, declarado.
- Formatacao determinista: JSON bonito; reindentacao por chavetas (basica, rotulada como tal) para JS/TS/CSS; remocao de espacos finais no resto. JSON invalido: erro sem tocar no texto.
- Enviar selecao a Muse: excerto com ficheiro e linhas vai como tarefa de analise no modo Code.

## Terminal — investigacao PTY (veredicto honesto)
Procurado: node-pty (ausente das dependencias), winpty (ausente), ferramentas de compilacao do Visual Studio nas pastas padrao (ausentes — coerente com o que ja sabiamos: sem MSVC nesta maquina). O node-pty para o Electron do Windows exige compilacao nativa com MSVC; compila-lo no WSL produziria um binario Linux incompativel com o processo do Windows. CONCLUSÃO: PTY real nao e viavel neste ambiente sem instalar o toolchain da Microsoft (instalacao pesada, fora do ambito autorizado). O terminal mantem sessoes persistentes por pipes (M2) e ganha escolha de shell (cmd/PowerShell/bash) via definicao termshell, ja suportada pelo nucleo e agora ligada na interface. A limitacao continua declarada no produto.

## Chat
- Pesquisa no historico: ja existia ligada (verificado).
- Biblioteca de prompts: guardar o texto do composer com um nome e inserir depois (definicao prompt_library).
- Rascunhos: o texto do composer e guardado por sessao (debounce 400 ms) e restaurado ao voltar a sessao — nada se perde ao trocar de chat.
- Linha do tempo de eventos: o painel de tarefas e o historico ja registam tarefas com estados/duracoes reais (M1/M5); o Command Center agrega-os.

## Command Center
Comando dedicado que agrega apenas dados REAIS: estado da ponte (batimento), tarefas Muse ativas e recentes, equipa por estado, saude da memoria, capturas, checkpoints, sessoes e analise do projeto (Intelligence Engine). Project Intelligence tambem continua acessivel diretamente (N2).

## Testes
N6: 8/8. Suite total: 199/199.
