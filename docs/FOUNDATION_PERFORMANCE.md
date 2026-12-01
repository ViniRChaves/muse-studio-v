# FOUNDATION — Desempenho (2026-12-01)

Método: mesma máquina (DESKTOP-327RRN3), mesmo instrumento da baseline — a métrica interna da app (`startup_ms` = início do processo → `did-finish-load`, gravada em Definicoes e exposta em `studio:app-info`). Amostras reais de lançamentos da build de teste FOUNDATION; sem benchmarks sintéticos apresentados como reais.

## Arranque
| | Valor |
|---|---|
| Baseline 6.0.0 / Electron 33.2.1 (FOUNDATION_BASELINE.md) | 862 ms |
| FOUNDATION / Electron 45.5.0 — 4 lançamentos medidos | 517, 413, 401, 532 ms |
| Mediana das amostras quentes (413/401) e frias intermédias | ~413–517 ms |

Leitura honesta: o arranque medido pelo próprio instrumento da app desceu de 862 ms para uma faixa de 401–532 ms. Amostras pequenas (n=4), mesma máquina e mesma base de dados; não é uma promessa de desempenho em outras máquinas.

## Tamanho do pacote
| | Tamanho |
|---|---|
| Instalado 6.0.0 | 243.2 MB |
| Build FOUNDATION antes da poda | 335.1 MB |
| Build FOUNDATION depois da poda | **325.2 MB** |

O crescimento vem do runtime Electron 45 (só o executável tem 250.4 MB; `dxcompiler.dll` 25.8 MB) — é o custo de sair de uma linha EOL (33) para uma linha com suporte de segurança (45). Poda aplicada em `tools/build-dist.js`: remover `better-sqlite3/deps/` (fontes C do SQLite, build-time apenas, 10.3 MB) da cópia de distribuição; o runtime carrega `prebuilds/win32-x64.node`. Verificado ao vivo após a poda: appInfo + leituras de BD (perfMeasure completo) funcionam.

## Memória e renderer (estado atual; a baseline não registou memória)
- Instância completa em repouso na Home: ~460 MB somados (processos principal/renderer/GPU/utilitários do Electron 45).
- Heap JS do renderer na Home: 18–20 MB; 1193 nós DOM.
- `studio:perf-measure` no projeto-demo (2 entradas — projeto pequeno, serve de sanidade, não de stress): listDir 0.75–1.4 ms, indexação 1.3–2.2 ms, pesquisa 1.0–4.0 ms.

## Crescimento de dados / fugas
- `muse-studio.db`: 331 776 bytes — exatamente o tamanho da baseline (sem crescimento anómalo).
- `bridge/events.jsonl`: 21 KB após semanas de uso real (cresce por tarefa; ritmo desprezível).
- Log de auditoria do Guardian: rotação a 1 MB (fase Guardian 2.0). Checkpoints: retenção + GC de blobs (fase Time Machine 2.0).
- Não foi feito um teste de fuga de várias horas em sessão contínua; o heap do renderer manteve-se estável (18–20 MB) entre lançamentos e vistas. Declarado como limite, não como garantia.
