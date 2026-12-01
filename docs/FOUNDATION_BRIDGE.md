# FOUNDATION — Bridge 3.0 (2026-12-01)

## O que mudou face a v2
- **Deduplicacao por identidade completa**: projeto + contexto + prompt + imagem + timeout. Duas camadas: o cliente devolve a tarefa existente (janela de 10 min) e o watcher mantem um registo persistente (`dedup.json`) — um duplicado que chegue por outro caminho e marcado `deduplicated` com `duplicateOf` e **nunca executa**.
- **Cancelamento com fases honestas**: `cancelTask` devolve `{ requested, phase }`. Fase `queued` = ainda nao saiu (cancelamento garantido). Fase `sent` = ja foi enviada a Muse: a execucao local e interrompida, mas a resposta pode ainda aparecer no chat — a mensagem de erro da tarefa diz exatamente isso (`cancelledAfterSend: true`). Tarefas terminadas devolvem `finished` sem fingir cancelamento.
- **Watchdog de timeout**: se o CLI exceder `timeoutSec + margem` (30 s; configuravel por `BRIDGE_TIMEOUT_GRACE_MS`), o processo e terminado e a tarefa fica `timeout` com a nota de que a mensagem pode ter sido entregue.
- **Falha de arranque do executavel**: erro de spawn do `musegadget` conclui a tarefa como `error` de imediato (na v2 ficava `working` ate ao watchdog).
- **Escritas atomicas** de estado/resposta/heartbeat/registo (tmp+rename): o app nunca le um ficheiro a meio da escrita.
- **Observabilidade**: estado por tarefa com `attempts`; `stats()` no cliente agrega contagens por estado + versao/atividade da ponte. Heartbeat versao 3.
- **Limite de fila**: o cliente recusa a 51a tarefa por enviar com erro claro (protecao contra ciclos de automacao).

## O que se manteve da v2
Workers paralelos (max 3, 1 por sessao), recuperacao pos-crash **sem reenvio** (estado `interrupted` com aviso), rotacao de sessao quando a Muse perde o chat (1 tentativa), retry unico de resposta vazia, lock com pid verificado.

## Limites honestos
- O SDK nao expoe modelo, contagem de tokens nem streaming; a ponte nao apresenta nenhuma dessas metricas.
- Cancelar depois do envio nao consegue "desenviar" a mensagem da Muse — apenas interrompe a espera local. A interface deve usar a fase para o dizer ao utilizador.
- O timeout do CLI (`--wait`) continua limitado a 600 s pelo SDK.

## Verificacao
- Suite comportamental `tests/f3.js` (14 casos) com watcher real e `musegadget` falso: conclusao, dedup nas duas camadas, cancelamento nas duas fases, watchdog, rotacao, recuperacao pos-crash sem reenvio, stats.
- Prova real pos-instalacao: tarefa via cliente v3 -> watcher v3 (heartbeat versao 3) -> Muse real -> resposta `PONTE V3 OK`, estado `done`, `attempts: 1`.
- Watcher v2 preservado no local de instalacao como `watcher.v2.bak.js`.
