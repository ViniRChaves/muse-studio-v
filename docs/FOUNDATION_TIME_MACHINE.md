# Time Machine 2.0 (FOUNDATION)

## Formato v2

Cada checkpoint guarda um manifesto (`manifest.json`, formato 2) com a lista de ficheiros e o respetivo hash SHA-256. O conteudo vive num **armazem de blobs por projeto** (`checkpoints/<projeto>/blobs/<2>/<sha256>`): conteudo identico e guardado uma unica vez, por isso checkpoints sucessivos so pagam o que mudou (o manifesto regista `bytesLogical` vs `bytesStored`).

Checkpoints v1 (pasta `files/` + manifesto sem hashes) continuam a aparecer na lista e a restaurar pelo caminho legado; a verificacao de integridade marca-os como `legacy`.

## Seguranca e integridade

- **Credenciais excluidas por politica**: `.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, chaves SSH, `.git-credentials`, `.npmrc` nunca entram num checkpoint (registados em `skipped` com o motivo). Diretorios excluidos: `node_modules`, `.git`, `dist`, `.muser`, `.cache`, `__pycache__`.
- **Verificacao**: `verify` re-hasheia todos os blobs referenciados; corrupcao ou blobs em falta sao reportados por ficheiro.
- **Manifesto validado**: no restauro, cada caminho do manifesto e validado contra a raiz do projeto antes de qualquer escrita (um manifesto adulterado com caminhos externos e bloqueado), e cada ficheiro encenado volta a ser hasheado.
- **Restauro encenado**: o arvore alvo e materializada numa pasta de staging, verificada, e so depois aplicada. O restauro NAO e globalmente atomico (o sistema de ficheiros nao oferece essa garantia) — por isso e obrigatorio o **checkpoint de seguranca** previo: se ele falhar, o restauro e abortado antes de tocar no projeto. Cada restauro fica registado num jornal (`restore-log.jsonl`: start/done/failed + checkpoint de seguranca associado).
- **Restauro seletivo**: um so ficheiro, com a mesma verificacao e checkpoint de seguranca.
- **Diff**: novos/alterados/removidos/iguais entre o checkpoint e a arvore atual (por hash no formato v2).

## Retencao

Politica configuravel (`tm_keep` = 30 checkpoints, `tm_max_mb` = 2048 MB por projeto, aplicados na criacao via IDE): apaga os mais antigos alem do limite e corre a recolha de blobs nao referenciados. Apagar um checkpoint manualmente tambem liberta os blobs orfaos.

## Testes

`src/tests/f2.js` (18 testes): dedup por hash, exclusao de credenciais, deteccao de corrupcao, recusa de restauro corrompido, espelho completo, checkpoint de seguranca, jornal, diff, restauro seletivo, legado v1 (listar + restaurar), retencao + GC, traversal de IDs. A suite historica `tests/n1.js` cobre o manifesto adulterado — regressao encontrada e corrigida durante esta fase (validacao de manifesto + contencao na staging).
