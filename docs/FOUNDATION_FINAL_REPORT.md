# FOUNDATION — Relatório final (Muse Studio V 6.1.0)

Missão de consolidação do Muse Studio V executada em 2026-12-01 sobre a branch `foundation` do repositório local. Cada fase tem documento próprio em `docs/FOUNDATION_*.md`; este relatório resume o estado final com as evidências medidas. Nenhum número aqui é estimado: contagens de testes, tempos e tamanhos foram medidos nas execuções registadas.

## Resultado em uma frase

A 6.0.0 (Electron 33, linha fora de suporte) tornou-se a **6.1.0** sobre **Electron 45.5.0**, com Guardian 2.0, Time Machine 2.0, Ponte 3.0, terminal PTY real (ConPTY), três idiomas de interface, deteção de segredos nas exportações, CI em duas plataformas e uma auditoria adversarial em dois ciclos — instalada e validada ao vivo no PC do utilizador, com rollback ensaiado.

## Fases e evidências

| Fase | Commit | Evidência principal |
|---|---|---|
| 0 — Baseline e backup | `0dc438c` | 403 testes verdes; backup verificável (sha256) em `~/backups/muse-studio-foundation-pre-20261201`; `docs/FOUNDATION_BASELINE.md` |
| Electron 45.5.0 | `86c25fb` | Zip oficial verificado por sha256; sonda de runtime (Node 24.22.3, Chromium 156); better-sqlite3 13.2.0 N-API |
| Guardian 2.0 | `5b35c05` | Perfis por capacidade no ponto único de IPC; auditoria JSONL; prova ao vivo: escrita negada em `readonly` e registada; `tests/f1.js` 18/18 |
| Privacidade (auditoria) | `762e441` | Gitleaks no histórico completo: nenhuma credencial real alguma vez publicada; identificadores pessoais removidos e republicados; prevenção (hook, workflow, secret scanning + push protection ativos) |
| Time Machine 2.0 | `9b0f370` | Blobs por conteúdo (SHA-256, dedup medido), restauro encenado e verificado, exclusão de credenciais, retenção+GC; `tests/f2.js` 18/18 |
| Ponte 3.0 | `37d87c6` | Dedup persistente por identidade completa, watchdog com estados honestos, cancelamento por fases; prova real com a Muse (`PONTE V3 OK`); `tests/f3.js` 14/14 |
| Export Center + segredos | `94f66b2` | Scanner com resultados só mascarados; IPC bloqueia exportação com segredos sem confirmação explícita; `tests/f4.js` 16/16 |
| Terminal PTY | `523ebfc` | `@lydell/node-pty` (ConPTY) provado sob Electron 45 antes de integrar; xterm real na UI; `tests/f5.js` 9/9 |
| i18n | `b5067be` | PT-BR/EN/ES com dicionários de chaves idênticas (~230); IDs persistidos intocados (testado); prova ao vivo nos menus e nas Definições; `tests/f6.js` 12/12 |
| UX/Design | `8f052c2` | Contraste recalculado dos tokens: as 20 combinações tema×acento ≥ 4.5 (antes havia falhas AA); guarda permanente `tests/f7.js` 26/26; screenshots reais inspecionadas |
| Desempenho | `363cdfc` | Arranque medido pela própria app: baseline 862 ms → amostras quentes ~413 ms (mediana); pacote 325,2 MB após poda (o crescimento é o runtime Electron 45) |
| Instalação profissional | `3e439d4` | Zero caminhos de máquina no código (guarda `tests/f8.js`); cartão de primeiros passos funcional; instalador reproduzível documentado e testado (exit 2 sem pasta App); arranque sem ponte provado ao vivo |
| Quality Lab | `34cddd3` | Classificação honesta das suites; **E2E real dos 20 fluxos** do briefing por CDP + 2 cenários negativos — todos reais, incl. a Muse a criar um ficheiro no projeto |
| CI + Docs | `4a7bb7b` | GitHub Actions (Ubuntu+Windows, sem credenciais); suite validada localmente nas duas plataformas (528 Linux / 514 Windows); README EN+PT, CHANGELOG, SECURITY, CONTRIBUTING |
| Gadget SDK | `d6d32ff` | Termos atuais verificados na fonte oficial; redação "ponte oficial" corrigida; declaração de independência; prova de que nenhum binário/token do SDK é distribuído |
| Auditoria adversarial | `accf379`, `c19c9cb` | 2 ciclos, baterias `adv1`/`adv2` (42 testes); 7 bypasses do Guardian fechados e provados ao vivo; `will-attach-webview` endurecido; código morto removido |
| Instalação final | `89cc30b` | 6.1.0 instalada (exit 0); Muse real com nonce pela app instalada; **rollback para 6.0.0 ensaiado** e reinstalação com persistência total |

## Testes

- **570 PASS / 0 FAIL** na suite completa (44 ficheiros) em Linux/WSL, no estado final.
- Windows (Node 22): 514 PASS / 0 FAIL medidos na fase de CI (a bateria `f3` declara skip explícito no Windows — o watcher é testado comportamentalmente onde corre em produção; as baterias adversariais posteriores são neutras ou auto-protegidas por plataforma).
- E2E real (Quality Lab): 20/20 fluxos + 2/2 negativos contra a aplicação verdadeira, com a Muse real.
- `npm audit` em `src`: 0 vulnerabilidades (2026-12-01).

## Segurança — modelo honesto

- O Guardian controla as operações mediadas pela IDE (ficheiros, terminal, execução, rede, caminhos externos) por perfil, com auditoria. **Não é uma sandbox** e **não controla** o que a Muse faz diretamente no dispositivo através do Gadget SDK — declarado no código e na documentação.
- Contenção de caminhos com validação lógica + `realpath` (anti-symlink/junção), verificada adversarialmente.
- Renderização de Markdown com escape total de HTML (verificado adversarialmente); webview de pré-visualização com sandbox, sem preload, navegação restringida e `will-attach-webview` endurecido.
- Exportações varridas por padrões de segredos com resultados apenas mascarados; exportação com segredos exige confirmação explícita.
- Nenhuma telemetria: a única saída de dados é a ponte para a Muse do próprio utilizador, através do SDK oficial instalado por ele.

## Integração Muse

Ponte 3.0 implantada e ativa (heartbeat v3). Provas reais nesta missão: tarefa via cliente v3 (`PONTE V3 OK`), E2E do Quality Lab (resposta com nonce + ficheiro criado pela Muse no projeto) e validação da instalação final (nonce `FINAL61XQ7` na app instalada). Limites do SDK, declarados: sem streaming, sem contagem de tokens, sem nome do modelo — a app não inventa esses dados.

## Instalador, backup e rollback

- Instalador reproduzível (csc.exe, códigos de saída documentados: 0 ok, 2 sem pasta App, 3 erro/ficheiros bloqueados).
- Kit da 6.1.0: `Desktop\Desktop\MUSE-STUDIO-V-6.1.0\`. Kit da 6.0.0 intacto para rollback: `Desktop\Desktop\MUSE-STUDIO-V\` — rollback **ensaiado** nesta missão, não apenas previsto.
- Backups: pré-FOUNDATION e pré-instalação final em `~/backups/`, com hashes registados.

## Pendências e limites declarados

- **Decisão do utilizador pendente:** os dois commits públicos originais da 6.0.0 têm o e-mail pessoal dele nos metadados de autor/committer. Corrigir exige reescrever o histórico público — **não executado** sem autorização específica dele. Todo o conteúdo já está limpo e os commits novos usam o endereço `users.noreply.github.com`.
- Cobertura de tradução: textos longos de ajuda, relatórios dinâmicos e parte do conteúdo dos hubs permanecem em PT-BR nesta fase (declarado em `docs/FOUNDATION_I18N.md`).
- Sem teste de fugas de memória de várias horas; arranque a frio pós-instalação medido uma vez (1.782 ms com depuração remota ativa).
- A conformidade com os termos do Gadget SDK está documentada com os riscos residuais em `docs/FOUNDATION_GADGET_SDK.md` — o SDK pode mudar ou ser retirado pela Meta (§5/§6 dos termos); a app continua a funcionar como IDE local nesse caso.
