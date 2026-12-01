# FOUNDATION — Privacidade do produto (2026-12-01)

## Principio
O Muse Studio V e uma aplicacao local. Os dados do utilizador (projetos, conversas, definicoes, checkpoints) vivem na sua maquina: pasta dos projetos escolhida por ele e `%APPDATA%\muse-studio` (base SQLite local).

## O que sai da maquina
- **Mensagens da ponte**: quando o utilizador envia uma tarefa no chat, o texto (e a imagem anexa, se existir) e entregue a **conta Muse do proprio utilizador** atraves do Muse Gadget SDK oficial (`musegadget send-user-msg`). Nada e enviado para servidores do autor nem de terceiros por esta via.
- **Pre-visualizacao (webview)**: carrega apenas os URLs/ficheiros que o utilizador abrir.
- **Ligacoes externas**: so quando o utilizador clica (abertura via sistema operativo).
- Nao ha telemetria, analytics nem "phone home" no codigo do processo principal nem nos modulos core (verificado por pesquisa de `fetch`/pedidos HTTP na auditoria FOUNDATION).

## Protecoes implementadas
- **Guardian 2.0**: perfis de permissao no ponto unico de IPC + registo de auditoria local em JSONL **so com metadados** (perfil, capacidade, operacao, alvo truncado, decisao) — nunca conteudo de ficheiros nem segredos.
- **Time Machine 2.0**: checkpoints excluem por politica ficheiros de credenciais (`.env*`, chaves privadas, `.npmrc`, etc.) e registam a exclusao no manifesto.
- **Motor de contexto**: recusa indexar conteudo com padroes de segredo (politica existente desde a 4.x).
- **Export Center (novo nesta fase)**: alem de excluir ficheiros de credenciais por nome, a exportacao **analisa o conteudo** dos ficheiros incluidos (`core/secretscan.js`): chaves privadas, tokens Muse/GitHub/OpenAI/Anthropic/AWS/Google, JWTs e atribuicoes suspeitas. A pre-visualizacao lista os ficheiros sinalizados (tipo + linha, valores **sempre mascarados**); a exportacao ZIP fica **bloqueada** ate o utilizador rever e confirmar explicitamente; o manifesto da exportacao regista os avisos (sem valores). Ficheiros binarios e > 1 MB nao sao analisados linha a linha (ficam fora do aviso por conteudo, mas a exclusao por nome continua a aplicar-se).
- **Auditoria do repositorio publico** (2026-12-01): ver `docs/PRIVACY_AUDIT_2026-12-01.md` — nenhuma credencial publicada; identificadores pessoais removidos e republicados; secret scanning + push protection ativos no GitHub.

## Limites honestos
- A deteccao e por padroes: reduz o risco de exportar segredos por engano, nao o elimina. Formatos desconhecidos ou segredos divididos podem nao ser detetados.
- O Guardian controla as operacoes mediadas pela IDE; nao e uma sandbox do sistema operativo nem limita o que o utilizador (ou a sua Muse, via Gadget) faz fora da aplicacao.
- A base de dados local nao esta cifrada; a protecao em repouso depende da conta do sistema operativo do utilizador.
