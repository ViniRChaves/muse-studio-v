# FOUNDATION — Auditoria adversarial (2 ciclos)

Auditoria ofensiva ao próprio produto, em dois ciclos de auditoria → correção → reteste, executada em 2026-12-01 sobre a branch `foundation`. Baterias permanentes: `src/tests/adv1.js` (26 testes) e `src/tests/adv2.js` (16 testes), integradas na suite (`tests/run-all.js`).

## Ciclo 1 — superfície de ficheiros, ZIP, Markdown, manifesto, Guardian

Bateria adv1 (módulos reais contra diretórios temporários):

- `files.resolveInside`: recusados `..`, `a/../../fora`, caminho absoluto de fora, byte nulo e **fuga por symlink** (incl. `writeFile` através de symlink) — 7/7.
- `extensions.installZip` (zip-slip): ZIP artesanal com `../evil.txt`, `sub/../../evil2.txt` e nome absoluto — a skill legítima instala, **nada é escrito fora da pasta da skill**, duplicado é recusado — 5/5.
- `core/markdown` (XSS): `<script>`, `<img onerror>`, link `javascript:` e aspa na URL — tudo inerte/escapado; renderização legítima intacta — 5/5.
- `core/secretscan`: token `mgst_` detetado, finding **nunca contém o segredo completo** (só máscara), referência `process.env` sem falso positivo — 3/3.
- `core/checkpoints`: manifesto adulterado com `rel` **absoluto** — restore recusado antes de qualquer escrita, nada criado no caminho absoluto, ficheiro original intacto — 3/3.
- `core/permissions`: perfil desconhecido cai para `workspace`; `custom` não pode desligar `read`; `readonly` nega `write` com `GUARDIAN_DENIED` — 3/3.

Resultado inicial: 24/26 — as 2 falhas eram **defeitos das asserções de teste**, verificados um a um (o Markdown escapava corretamente; o `createGuard` exigia `audit.record`, não uma função). Asserções corrigidas para a propriedade de segurança real; **nenhum comportamento do produto foi alterado para fazer um teste passar**.

### Defeitos reais encontrados na revisão do ciclo 1 (e corrigidos)

1. **Bypasses do Guardian no mapa de capacidades.** Dos 177 handlers IPC, 25 tinham capacidade associada. A revisão encontrou operações equivalentes às já controladas **sem** capacidade: `studio:delete` (apagar ficheiro — `studio:file-trash` tinha `delete`, este não), `studio:project-delete-disk` (apagar a pasta de um projeto), `studio:checkpoint-restore` e `studio:checkpoint-restore-file` (escrevem no projeto), `studio:builds-run`, `studio:skills-run` e `studio:tool-launch` (executam). **Corrigido:** as 7 entradas foram adicionadas ao `HANDLER_CAPS`. **Prova ao vivo** (build de teste, perfil `readonly`): `studio:delete` e `studio:checkpoint-restore` negados com a mensagem do Guardian, ficheiro intacto no disco; perfil reposto para `workspace`.
2. **`will-attach-webview` em falta.** Existiam guardas de navegação e de permissões para guests, mas nenhuma validação no momento de anexar. **Corrigido:** em `web-contents-created`, janelas registam `will-attach-webview` que remove qualquer `preload` e força `nodeIntegration=false`, `contextIsolation=true`, `sandbox=true`. **Prova ao vivo:** a pré-visualização local (`#pv-web`) continua a carregar páginas `file://` e a executar leitura do título — a funcionalidade não foi quebrada pelo endurecimento.
3. **Código morto:** `src/bridge-watcher-v3.js` estava versionado sem qualquer referência (o watcher canónico é `bridge/bridge-watcher.js`). Removido.
4. **Erro de concatenação** na mensagem `NEXUS_SKILL_UNTRUSTED` em `main.js` (o `+ skillId +` estava dentro do literal). Corrigido.

### Exclusões deliberadas (revistas, não esquecidas)

- `term-line`/`term-raw`/`term-pty-write`/`term-pty-resize`: escrever numa sessão já aberta não tem capacidade própria; a **criação** da sessão é o ponto controlado (`exec` em `term-open`/`term-pty-open`/`studio:term`). Mudar de perfil aplica-se a sessões novas — comportamento documentado desde a fase Guardian.
- `ext-install-zip`/`ext-create`/`ext-remove`: escrevem apenas no diretório de skills da própria app, sem executar nada; a execução de scripts de skills (`skills-run`) passou a estar sob `exec`.
- `export-zip`: o destino é escolhido pelo utilizador num diálogo nativo de gravação; o conteúdo já passa pelo bloqueio de segredos da fase de Privacidade.
- `chat-send` e o caminho do agente: o Guardian controla o que a IDE executa a pedido do renderer; **não controla o que a Muse faz diretamente no dispositivo através do Gadget SDK** — âmbito honesto declarado em `core/permissions.js` e em `docs/FOUNDATION_GUARDIAN.md`.

## Ciclo 2 — exportador, cliente da ponte, registo de auditoria

Bateria adv2 — 16/16 sem defeitos do produto:

- `core/exporter`: `.env` excluído como segredo; **symlink para fora do projeto não é incluído** na recolha; ficheiro com token gera aviso **mascarado** (o JSON completo do resultado não contém o token).
- `core/bridge` (cliente v3): dedup por identidade completa devolve a mesma tarefa sem duplicar na inbox; prompt diferente cria tarefa nova; cancelar `queued` regista o pedido com fase honesta; cancelar desconhecido devolve `unknown` sem escrever; **ids com traversal (`../`) são recusados** em `cancelTask` e `getReply`; fila cheia (50) recusa a 51.ª com erro claro; `stats()` responde sem ponte ativa.
- `core/auditlog`: `recent()` ignora linhas corrompidas; rotação a 1 MB cria `.1` e recomeça o ficheiro.

## Estado após os 2 ciclos

- Suite completa: **570 PASS / 0 FAIL** (44 ficheiros; era 528 antes da auditoria — +42 testes adversariais permanentes).
- Nenhuma proteção de segurança foi desativada ou enfraquecida para testes passarem; as únicas alterações a testes foram as 2 asserções do ciclo 1, documentadas acima.
- Limites que permanecem (declarados): o scanner de segredos é por padrões — segredos ofuscados (p. ex., base64 partido) não são detetados; o Guardian não é uma sandbox e não controla o caminho direto do Gadget SDK; a pré-visualização webview restringe navegação para `file:`/localhost e abre o resto externamente, mas páginas locais do projeto executam no guest com as suas próprias permissões de página (sandbox ativo, sem preload, sem Node).
