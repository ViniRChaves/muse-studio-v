# FOUNDATION — Instalação final e validação ao vivo (2026-12-01)

Build final a partir do HEAD da branch `foundation` (commit `c19c9cb`), instalada no PC do utilizador sobre a 6.0.0, com ensaio real de rollback e reinstalação.

## Sequência executada (tudo verificado, nada presumido)

1. **Backup pré-instalação:** cópia da base de dados real (`muse-studio.db` 331.776 B + wal/shm) para `~/backups/muse-studio-foundation-preinstall-20261201/`.
2. **Kit 6.1.0:** `Desktop\Desktop\MUSE-STUDIO-V-6.1.0\` com o instalador (10.752 B, o mesmo binário recompilado e documentado na fase de Instalação) e a pasta `App` construída do HEAD (316 ficheiros; exe sha256 `231ab12b…`, idêntico ao da build de teste — build determinístico no conteúdo da app).
3. **Instalação:** instalador `/auto` → **EXITCODE=0**.
4. **Validação da 6.1.0 instalada** (CDP sobre a app instalada): `appInfo` = 6.1.0 / Electron 45.5.0 / Node 24.22.3; projetos preservados (`projeto-demo`); definições do utilizador intactas (tema oled, acento violet, pt-BR, escala 100, densidade confortável, chat à direita); Guardian em `workspace`; ponte **ativa v3**; cartão de primeiros passos visível (o utilizador ainda não o dispensou — `firstrun_done` por definir, como pretendido). Arranque medido pela própria app: 1.782 ms no primeiro arranque pós-instalação (frio, com depuração remota) e 832 ms num arranque posterior.
5. **Muse real pela app instalada:** abertura do projeto pela lista da Home, envio pela caixa de chat real (`sendChat()`), resposta da Muse com o nonce exato `FINAL61XQ7` presente no histórico da sessão — prova de ponta a ponta (app → ponte v3 → SDK oficial → conta do utilizador).
6. **Rollback ensaiado:** instalador do kit 6.0.0 (`MUSE-STUDIO-V\`) `/auto` → EXITCODE=0; a app arrancou como **6.0.0 / Electron 33.2.1** com projetos e tema intactos.
7. **Reinstalação da 6.1.0:** `/auto` → EXITCODE=0; `appInfo` 6.1.0 / 45.5.0; o histórico com o nonce `FINAL61XQ7` **persistiu** através de instalação → rollback → reinstalação (a base de dados nunca é tocada pelos instaladores).
8. Instância de validação fechada no fim; a app fica instalada e por abrir pelo utilizador, com o cartão de primeiros passos à espera dele.

## Estado final da máquina

- Instalado: **Muse Studio V 6.1.0** em `%LOCALAPPDATA%\Programs\Muse Studio Nexus`.
- Rollback disponível: kit 6.0.0 intacto em `Desktop\Desktop\MUSE-STUDIO-V\` + backups em `~/backups/` (incl. pré-FOUNDATION e pré-instalação final).
- Kit da versão instalada: `Desktop\Desktop\MUSE-STUDIO-V-6.1.0\` (instalador + App).
