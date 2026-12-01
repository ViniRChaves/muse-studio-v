# Ponte Muse — watcher

O watcher é o mensageiro local entre o Muse Studio V e a sua Muse.

- `bridge-watcher.js` — observa a pasta da ponte (a pasta onde ele próprio está), entrega cada tarefa ao CLI oficial `musegadget` (`send-user-msg --wait`, com suporte a imagens), mantém uma sessão por projeto em `sessions/`, estados em `status/`, respostas em `outbox/`, cancelamentos por arquivos em `cancel/` e um `heartbeat.json` por segundo. Máximo de 3 tarefas em paralelo, 1 por sessão. Após uma falha de energia/crash, tarefas interrompidas são marcadas — nunca reenviadas em silêncio.
- `boot-watcher.sh` — arranque idempotente com ficheiro de lock (um watcher por máquina).

## Instalação (a sua máquina, a sua Muse)

1. Tenha o **Muse Gadget SDK** instalado e o **PC pareado como gadget** na sua conta Muse.
2. Copie `bridge-watcher.js` e `boot-watcher.sh` para a pasta da ponte: `<home>/Desktop/Desktop/MUSE-STUDIO/bridge` (é a pasta que a app usa por omissão).
3. Arranque: `sh boot-watcher.sh` — se o binário `musegadget` não estiver em `/opt/musegadget/venv/bin/musegadget`, defina `MUSEGADGET_BIN`.
4. Abra o Muse Studio V: a barra de status reflete o `heartbeat.json`.

Sem chaves nem tokens neste código: a autenticação é a do SDK na sua conta.
