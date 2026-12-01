#!/bin/sh
# Arranca o watcher da ponte Muse (um por maquina). Uso: sh boot-watcher.sh
# Requer: Node.js e o Muse Gadget SDK instalado (comando musegadget no PATH
# ou MUSEGADGET_BIN a apontar para ele).
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$DIR" || exit 1
if [ -f watcher.lock ]; then
  pid=$(cat watcher.lock 2>/dev/null)
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then echo "watcher ja a correr (pid $pid)"; exit 0; fi
  rm -f watcher.lock
fi
nohup node bridge-watcher.js > watcher.log 2>&1 &
echo $! > watcher.lock
echo "watcher iniciado (pid $!) em $DIR"
