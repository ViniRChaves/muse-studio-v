# FOUNDATION — Baseline (Fase 0: auditoria e backup)

Data da auditoria: 2026-12-01 (America/Sao_Paulo). Auditor: Muse (SilverBadger Research), no PC do utilizador via gadget pareado.

## 1. Identidade do produto

- Produto: **Muse Studio V** — slogan "Develop without limits."
- Versão: **6.0.0** (fonte única: `src/core/brand.js`, lê `package.json`).
- Stack: Electron **33.2.1** / Node **20.18.1** (medido via `appInfo` na app instalada), Monaco 0.45 vendored, better-sqlite3 ^11.8.1 (única dependência de runtime no `package.json`).

## 2. Código-fonte e Git

- Fonte real: `~/muse-studio-nexus` (WSL2 Ubuntu-24.04, utilizador local).
- Branch local: `master` @ `d7bf764` ("docs: Monaco via pacote oficial no guia de build"), árvore de trabalho **limpa** (sem alterações não commitadas).
- **Sem remote git configurado** no repositório local.
- GitHub oficial: `ViniRChaves/muse-studio-v` (público), branch `main` @ `c80d9027`, 221 ficheiros — publicado em 2026-12-01 **via API** (não via git push). Divergência a reconciliar na fase de publicação FOUNDATION: `master` local vs `main` remoto, sem remote.
- Branch de trabalho criada: **`foundation`** (a partir de `d7bf764`).

## 3. Instalação atual

- Pasta: `%LOCALAPPDATA%\Programs\Muse Studio Nexus` (identificadores preservados desde a v3).
- Executável: `Muse Studio V.exe`; `package.json` instalado = 6.0.0; instalação limpa de 243 MB (V9).
- Dados: `%APPDATA%\muse-studio\` — `muse-studio.db` 331.776 bytes (+ WAL/SHM ativos).
- Projetos na lista: Projetinho (id 16) e projeto-demo (id 60). Definições do utilizador: tema claro, acento rose.
- Atalhos "Muse Studio V" presentes; rollback imediato: kit 5.0.1 intacto + `~/backups/muse-studio-v-pre-20261201`.

## 4. Testes — baseline

- Suite completa executada em 2026-12-01 ~04:05: **403 PASS, 0 FAIL** (log: `/tmp/foundation-tests.log`).
- Composição: 316 legados (suíte base + M1–M7 + N1–N9 + A1–A9) + V2 16 + V3 10 + V4 10 + V5 10 + V6 11 + V7 11 + V8 12 + V10 7.
- Natureza (a classificar na fase Quality Lab): mistura de testes comportamentais de módulos core e testes-contrato sobre o código-fonte.

## 5. Métricas de comparação (iniciais)

| Métrica | Baseline |
|---|---|
| Versão da app | 6.0.0 |
| Electron / Node (runtime) | 33.2.1 / 20.18.1 |
| Testes | 403 PASS / 0 FAIL |
| Arranque (appInfo) | 862 ms (medição pós-V, 2026-12-01) |
| Tamanho da instalação | 243 MB |
| Tamanho da BD | 331.776 bytes |

## 6. Backup pré-FOUNDATION (verificável)

Local: `~/backups/muse-studio-foundation-pre-20261201/` (fora do repositório; nunca publicar).
Conteúdo: `source.tar.gz` (fonte + .git, sem `node_modules`/`dist`), `muse-studio.db` + `-wal` + `-shm`, `installed-package.json`, `build-manifest.json`, `SHA256SUMS.txt`.

- source.tar.gz — `4a69f6fcf2555eced10553522af010df533d85e7f230b57718bf521065da0697`
- muse-studio.db — `bf5e984c234482eea22f64db027b1f5c37bca3b1ff25cd5a10f1c5def1767338`
- installed-package.json — `8543389c594837224d3af1d8e5a49cf2fee05cbfad1816f9e109a24a003b9148`

## 7. Riscos e achados iniciais

1. **Electron 33 fora da janela de suporte** (a série 33 terminou o suporte em 2025) — atualizar para uma série estável suportada é o objetivo central da fase de dependências. O Electron **não é dependência npm**: `build-dist.js` usa `NEXUS_ELECTRON_RUNTIME` ou, por omissão, o runtime guardado em `~/backups/muse-studio-v3.0-20261130/installed` — acoplamento frágil e não portável (risco §11 da missão).
2. **Guardian com âmbito limitado**: protege as operações que passam pelas APIs da IDE; as ações que a Muse executa diretamente no dispositivo pareado (fora da IDE) não são controladas por ele. Nunca apresentar como sandbox total; perfis + documentação honesta na fase Guardian 2.0.
3. **Terminal sem PTY** (execução por comandos, sem sessões interativas) — investigar ConPTY/node-pty na fase do terminal.
4. **Repositório local sem remote** e divergência `master`/`main` — reconciliar na publicação sem force push.
5. **Executável não assinado** (SmartScreen) — limitação conhecida, sem certificado disponível.
6. **Capturas de píxeis** da interface dependem de sessão Windows desbloqueada (a verificação tem sido por DOM/estilos computados via CDP).
7. `package-lock.json` presente (16.587 bytes) mas mínimo — a reprodutibilidade do build depende do runtime externo (ponto 1).

## 8. Escopo confirmado da atualização FOUNDATION

Fases 1–17 da comissão de 2026-12-01, **incluindo o pedido adicional do utilizador: opção de idioma da interface (i18n)** — PT-BR (atual), EN e ES, com camada de tradução que **não** altera IDs persistidos (ex.: gatilho de automação `ficheiro-alterado` e atalho `ficheiros` são contratos de dados e mantêm-se).

Critério de comparação final: este documento. Nenhum ganho será declarado sem medição equivalente.
