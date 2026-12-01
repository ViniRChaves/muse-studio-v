# PUBLIC READY — Baseline (2026-12-01)

Missao: PUBLIC READY — Cross-Platform Edition. Versao de partida: **6.1.0**.
Versao alvo: **6.2.0**. Branch de trabalho: **public-ready** (criada a partir
de `foundation` @ `05679cb`).

## Estado inicial verificado

| Item | Evidencia |
|---|---|
| Repositorio local | `~/muse-studio-nexus`, branch `foundation` @ `05679cb`, working tree limpo |
| GitHub `main` | `32e7a225` (348 blobs); repo publico, Secret Scanning + Push Protection ativos |
| Instalacao local | `%LOCALAPPDATA%\Programs\Muse Studio Nexus` = **6.1.0** (package.json instalado confere com o repo) |
| Banco de dados | `%APPDATA%\muse-studio\muse-studio.db`, 331.776 B, inalterado desde a baseline FOUNDATION |
| Testes (corrida fresca, 2026-12-01) | Suite completa: **44 ficheiros, todos verdes, 0 FAIL** (contagem FOUNDATION: 570 PASS) |
| CI (ultima run em `main`, `32e7a225`) | secret-scan **success**; job Linux **success**; job Windows **failure no passo 4 `npm ci`** (suite nem arranca) — evidencia via API de jobs |
| Release v6.1.0 | Apenas o instalador de 10.752 B; o instalador exige a pasta `App` irma — **nao e autossuficiente** (gap conhecido) |
| Website | 4 URLs publicas verificadas HTTP 200; GitHub Pages `built` a partir de `gh-pages` |
| Disco | C: 23 GB livres (90% usado); WSL `/`: 945 GB livres |
| Recursos de build | Node v22.14.0 (WSL + Windows), runtime Electron 45.5.0 pre-descarregado, `node_modules-win` pre-instalado (better-sqlite3 13.2.0 + node-pty) |

## Relatorios anteriores lidos

- `docs/FOUNDATION_FINAL_REPORT.md` — pendencias: CI Windows vermelha; instalador dependente da pasta `App`.
- `docs/GLOBAL_SHOWCASE_FINAL_REPORT.md` — pendencias herdadas: CI Windows; apresentacao na comunidade Muse BLOCKED (aguarda login do autor no Discord — fora do ambito desta missao, que proibe divulgacao em foruns/redes).

## Backup verificavel (antes de qualquer alteracao)

`~/backups/muse-studio-publicready-pre-20261201/`

- `source.tar.gz` — sha256 `eb4a7c151a0084d5cd3d041d637f5736b323087191e905374613bc75e28999ee`
- `muse-studio.db` — sha256 `be9f91258c52f78acdce98e2927d6d8327c97abc96bd9001c3c362f47310636c`

Projetos, historicos, configuracoes, skills e o pareamento Muse existentes
ficam preservados; nenhuma alteracao foi feita antes deste backup.

## Ordem de execucao

1. Corrigir a CI (matriz Windows/macOS/Ubuntu) — seccao 4 da missao.
2. Camada Platform Adapter — seccao 5.
3. Distribuicoes Windows/macOS/Linux — seccoes 6–8.
4. Funcionalidades novas (Wizard, Explore, Review, Doctor, Updates) — seccoes 10–14.
5. Website, documentacao, release 6.2, instalacao local — seccoes 15–35.
