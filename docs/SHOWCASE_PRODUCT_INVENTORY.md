# SHOWCASE — Inventário do produto (fonte de verdade)

Auditoria pré-lançamento do **Muse Studio V 6.1.0**, executada em 2026-12-01 sobre o estado final da missão FOUNDATION (repo local, branch `foundation`, HEAD `f025a70`). Este documento é a **fonte de verdade** para website, vídeos, publicações e documentação pública da missão GLOBAL SHOWCASE. **Nenhuma funcionalidade pode ser anunciada como operacional sem evidência registada aqui.**

## Verificação executada nesta auditoria

| Verificação | Resultado | Evidência |
|---|---|---|
| Suite completa de testes (re-execução SHOWCASE) | **570 PASS / 0 FAIL**, 44 ficheiros | `npm test` em 2026-12-01 ~06:32 -03, log `/tmp/showcase-tests.log` no dispositivo |
| E2E real dos 20 fluxos principais (FOUNDATION Quality Lab) | **20/20 reais + 2/2 cenários negativos** | Sondas CDP contra a build 6.1.0; `docs/FOUNDATION_QUALITY_LAB.md` |
| App instalada (6.1.0) validada ao vivo | **OK** — versão/Electron confirmados, definições e projetos preservados | `docs/FOUNDATION_FINAL_INSTALL.md` |
| Integração real com a Muse pela app instalada | **OK** — resposta exata ao nonce `FINAL61XQ7` | Validação FOUNDATION 2026-12-01 ~06:09 -03 |
| Ponte 3.0 implantada | **Ativa**, heartbeat v3, estado idle | Serviço `muse-bridge.service` no PC do utilizador |
| `npm audit` em `src/` | **0 vulnerabilidades** (2026-12-01) | Missão FOUNDATION, fase CI |
| Varredura de credenciais (Gitleaks 8.21.2) | **Nenhuma credencial real alguma vez publicada** | `docs/PRIVACY_AUDIT_2026-12-01.md` |
| Metadados pessoais no histórico público | **Removidos** — rewrite autorizado pelo utilizador e executado em 2026-12-01; cadeia pública só com identidade `users.noreply.github.com` (verificado via API: 0 ocorrências do e-mail pessoal) | Relatório de privacidade + verificação pós-rewrite |
| Secret Scanning + Push Protection do GitHub | **Ativos** (verificado via API) | Auditoria de privacidade 2026-12-01 |

## Funcionalidades verificadas (podem ser anunciadas)

| Funcionalidade | Estado | Evidência e limites |
|---|---|---|
| AI Workspace (chat com a Muse via ponte local) | VERIFIED | Provas reais com nonces (`PONTE V3 OK`, E2E `QLMX4FZHZX`, `FINAL61XQ7`); a Muse remota criou ficheiro real no projeto durante o E2E. **Limites do SDK: sem streaming, sem contagem de tokens, sem nome do modelo; envio ≤600 s.** |
| Monaco Code Editor | VERIFIED | Monaco 0.45 vendored; multi-separador, ações de editor estilo VS Code, rascunhos não guardados persistidos por projeto. |
| Context Engine | VERIFIED | Pesquisa FTS5 (SQLite) sobre o projeto; coberto por suite e E2E. |
| Project Memory | VERIFIED | Sessões e contexto por projeto persistidos em SQLite local; histórico preservado entre instalações (provado no rollback/reinstalação). |
| Skills | VERIFIED | Sistema de skills executáveis; execução mediada pelo Guardian (cap `exec`). |
| Guardian 2.0 | VERIFIED (âmbito declarado) | Perfis por capacidade no ponto único de IPC, auditoria JSONL; provas ao vivo de negação em `readonly`. **Controla apenas operações mediadas pela IDE — não é uma sandbox e não controla o que a Muse faz diretamente no dispositivo via Gadget SDK.** |
| Time Machine 2.0 | VERIFIED | Checkpoints v2 com SHA-256 por ficheiro, blobs deduplicados por conteúdo, restauro encenado e verificado, restauro seletivo, diff, retenção+GC, exclusão de credenciais. **Restauro não é globalmente atómico — é encenado, verificado e registado.** |
| Terminal (PTY real) | VERIFIED | ConPTY via `@lydell/node-pty`, xterm na UI; prova ao vivo `PTY_APP_42` / `QL_TERM_42`. Modo linha mantido. |
| Game Studio | VERIFIED | Módulo de ferramentas para jogos 2D, coberto por suite. |
| Pixel Art Editor | VERIFIED | Editor de pixel art com canvas, paletas e exportação; coberto por suite e sondas de UI. |
| Quality Lab | VERIFIED | Painel de qualidade/benchmarks reais da própria app; classificação honesta das suites em `docs/FOUNDATION_QUALITY_LAB.md`. |
| Export Center | VERIFIED | Exportação ZIP com CRC verificado; varredura de segredos com resultados apenas mascarados; exportação com segredos exige confirmação explícita (provado ao vivo). A gravação do ZIP usa a caixa de diálogo nativa. |
| Project Management | VERIFIED | Projetos, sessões, modos (9), equipas (13 papéis + papéis personalizados), worktrees — cobertos por suite e E2E. |
| i18n PT-BR / EN / ES | VERIFIED (cobertura declarada) | ~230 chaves, conjuntos idênticos nos 3 idiomas; zonas protegidas nunca traduzidas (editor, terminal, chat). **Textos longos de ajuda, relatórios dinâmicos e parte dos hubs permanecem em PT-BR nesta fase.** |
| Temas (5) e acessibilidade | VERIFIED | Dark/Light/Midnight/OLED/Custom; contraste ≥4,5 em todas as 20 combinações tema×acento (guarda permanente `tests/f7.js`). |
| Integração Git | VERIFIED | Decorações na árvore, painel de problemas real, operações Git mediadas. |
| Builds, tarefas longas, extensões | VERIFIED | Runner de builds, long tasks, instalação de extensões ZIP com proteção anti zip-slip (bateria adversarial). |
| Arranque e desempenho | VERIFIED (medição) | `startup_ms` medido pela própria app: mediana quente ~413 ms nas amostras da build de teste; pacote 325,2 MB (runtime Electron 45). Sem teste de fugas de várias horas — limite declarado. |

## Limitações que devem ser declaradas (não esconder)

1. A integração com a Muse exige a **conta Muse do próprio utilizador**, o **Muse Gadget SDK oficial instalado por ele** e o pareamento do seu dispositivo. Nada disso é distribuído com a app.
2. O SDK não expõe streaming, contagem de tokens nem nome do modelo — a app não inventa esses dados.
3. O executável não é assinado digitalmente.
4. O instalador trabalha com a pasta `App` ao lado, gerável a partir do código-fonte (documentado no README).
5. O Guardian não é uma sandbox (ver acima).
6. Cobertura de tradução parcial fora do PT-BR (ver i18n).
7. Os termos do Gadget SDK (§5/§6) declaram que o SDK não é uma plataforma de desenvolvimento suportada e pode mudar ou ser retirado — a app continua a funcionar como IDE local nesse caso.

## Segurança e privacidade (estado verificado)

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`; CSP ativa; webview de pré-visualização endurecida (`will-attach-webview` força sandbox e remove preloads).
- Contenção de caminhos com validação lógica + `realpath` (anti-symlink/junction), verificada adversarialmente.
- Renderização Markdown com escape total de HTML (verificada adversarialmente contra XSS).
- Sem telemetria: a única saída de dados é a ponte para a Muse do próprio utilizador, através do SDK oficial instalado por ele.
- Histórico público do repositório sem e-mail pessoal (rewrite 2026-12-01, verificado).

## Conformidade Gadget SDK (resumo; detalhe em docs/FOUNDATION_GADGET_SDK.md)

- Projeto **independente e experimental**, sem afiliação nem endosso da Meta — declarado em README, website e publicações.
- Licença MIT cobre o código da app; **não** concede direitos sobre os serviços Muse.
- Nenhum token é distribuído; nenhum binário do SDK está no repositório nem nas builds (verificado).
- A inferência acontece no serviço Muse do utilizador — nunca apresentar como processamento offline.

## Errata registada

`docs/FOUNDATION_FINAL_REPORT.md` (secção Pendências) regista como pendente a decisão sobre os metadados de e-mail dos commits originais. Essa decisão foi tomada e executada em 2026-12-01 (autorização do utilizador; rewrite verificado). A pendência está **resolvida**; este inventário prevalece sobre essa passagem do relatório.

## Regra de utilização deste inventário

Toda a afirmação pública sobre o produto (website, README, vídeos, publicações, case study) tem de corresponder a uma linha VERIFIED desta tabela, respeitando os limites declarados. Funcionalidades fora desta lista não são anunciadas.
