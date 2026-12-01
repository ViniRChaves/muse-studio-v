# Quality Lab — harness E2E (CDP)

Scripts executados na fase Quality Lab da FOUNDATION (2026-12-01), contra a build real da aplicação com `--remote-debugging-port=9225`, usando o kit CDP interno (`cdp.js`: `evaluate`/`screenshot`).

Ordem de execução:

1. `e2e-a.js` — fluxos F1–F18 (primeira passagem).
2. `e2e-a2.js` — repete os fluxos que a primeira passagem não conseguiu exercitar por defeitos do próprio harness (abertura de ficheiro pelo modelo errado, interpolação do sid do PTY) e funde os resultados.
3. `e2e-a3.js` — F5/F7/F11/F12/F17/F18 com o caminho real de gravação (keydown em `#editor`) e esperas reais.
4. Matar a instância, relançar, `e2e-b.js` — F19/F20 (persistência) + limpeza do projeto de teste.

Variáveis: `QL_DIR` — pasta do projeto de teste e dos JSON de resultados/estado (por omissão, a temporária do SO). Os scripts correm a partir de uma pasta que contenha `cdp.js`.

Os resultados completos, com a classificação REAL/PARCIAL/BLOQUEADO por fluxo, estão em `docs/FOUNDATION_QUALITY_LAB.md`.
