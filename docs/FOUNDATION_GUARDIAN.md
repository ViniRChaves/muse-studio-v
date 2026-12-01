# Guardian 2.0 — permissoes granulares (FOUNDATION)

## Ambito (honesto)

O Guardian controla as operacoes que **a IDE executa** a pedido da sua interface: ficheiros dentro de projetos registados, terminal, git de leitura, abertura de caminhos/URLs e servidores de desenvolvimento. As acoes que a **Muse executa diretamente no dispositivo pareado** atraves do Gadget SDK **nao passam pela IDE** e nenhum perfil do Guardian as pode bloquear — esse caminho e governado pelo pareamento e pelas permissoes do proprio SDK. O Guardian nao e uma sandbox do agente; e o sistema de permissoes da aplicacao.

## Perfis

Capacidades: `read`, `write`, `create`, `delete`, `move`, `exec`, `externalRead` (copiar ficheiros de fora para dentro do projeto), `outsideRoot` (abrir caminhos fora de projetos registados), `network` (abrir URLs externas).

| Perfil | Capacidades |
|---|---|
| Somente leitura | apenas `read` |
| Workspace (padrao) | todas exceto `outsideRoot` |
| Desenvolvedor | todas, incluindo `outsideRoot` |
| Administrativo | todas (equivalente a Desenvolvedor nas capacidades atuais; reservado) |
| Personalizado | interruptores por capacidade (a leitura e sempre permitida) |

O perfil guarda-se nas definicoes (`guardian_profile` / `guardian_custom`) e aplica-se de imediato, sem reiniciar. Sessões de terminal ja abertas nao sao interrompidas por uma mudanca de perfil; o bloqueio aplica-se a novas sessoes e comandos.

## Fronteira de ficheiros

`resolveInside` (core/files.js) valida: contencao logica (com comparacao insensivel a maiusculas no Windows), caminho real do ancestral existente mais proximo (bloqueia fugas por symlinks e juncoes para fora da raiz), e rejeita bytes nulos. A raiz de cada operacao tem de ser um projeto registado (makeRootValidator).

Limitacao conhecida: existe uma janela teorica de corrida (TOCTOU) entre a validacao do caminho real e a operacao de ficheiro; as APIs de ficheiros do Node nao oferecem resolucao atomica imune a isto. As escritas usam ficheiro temporario + rename na mesma pasta.

## Auditoria

Operacoes sensiveis (`delete`, `exec`, `externalRead`, `outsideRoot`) e **todas as negacoes** sao registadas em `%APPDATA%\muse-studio\guardian-audit.jsonl` (rotacao a 1 MB, 1 geracao). Cada registo tem apenas metadados: instante, perfil, capacidade, operacao, alvo (truncado) e decisao. Nunca se regista conteudo de ficheiros nem segredos. Os registos recentes aparecem em Definicoes > Guardian.

## Testes

`src/tests/f1.js` (18 testes comportamentais): fugas logicas (`..`, absolutos, byte nulo), fugas por symlink de diretorio e de ficheiro, symlink interno permitido, matriz de perfis, negacao com codigo `GUARDIAN_DENIED`, auditoria de negacoes e de `exec`, e rotacao do log.
