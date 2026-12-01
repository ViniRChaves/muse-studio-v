# NEXUS 4.0 — M1: Seguranca e Estabilidade (2026-11-30)

## Correcoes aplicadas em ~/muse-studio-nexus/src (v3 intacto)
1. Prompt sem truncamento silencioso: removido slice(0,8000) de main.js. Limite explicito de 120000 chars com erro visivel e nada enviado. Instrucoes personalizadas ja nao sao cortadas a 2000. Anexos @: limite explicito de 10 ficheiros, conteudo integral (readFile ja limita 1 MB/ficheiro).
2. Timeout configuravel: definicao task_timeout_sec (padrao 1800s, clamp 60-7200) em vez de 600 fixo; o watcher passa timeoutSec ao musegadget --wait (verificado no watcher v3, linha 109).
3. Ponte atomica + anti-duplicacao: core/bridge.js escreve .tmp+rename e calcula fingerprint sha256 (projeto+contexto+prompt); tarefa identica em <10 min na inbox devolve a existente com deduplicated:true (exposto no retorno de chat-send).
4. Checkpoints honestos: limite por ficheiro 5 MB -> 256 MB configuravel (NEXUS_CP_MAX_FILE); ficheiros excluidos vao para manifest.skipped com motivo — nada desaparece em silencio.
5. Historico paginado: db.listMessages devolve a ULTIMA pagina (DESC+reverse) com beforeId para paginas anteriores; handler chat-history aceita limit/beforeId. Corrige o defeito de devolver as primeiras 300.
6. Guardian IPC: validador R() no processo principal — qualquer root/cwd vindo do renderer tem de coincidir com um projeto registado na BD (27+ usos convertidos). open-external so dentro de projetos registados; open-url so http/https. project-add-path continua a ser o ato explicito de registar uma pasta (equivalente ao dialogo de abrir pasta).
7. Escrita com deteccao de conflito: files.readFile devolve hash sha256; files.writeFile e writeBase64 sao atomicos (tmp+rename); writeFile com expectedHash desatualizado lanca NEXUS_CONFLICT sem sobrescrever. Renderer guarda o hash por separador e, em conflito, mostra a barra de conflito existente (3 opcoes da v3).
8. Distro WSL configuravel: definicao wsl_distro / env MUSE_STUDIO_WSL_DISTRO, padrao Ubuntu-24.04.
9. Suite reproduzivel (defeito A do M0 corrigido): npm install na fonte (38 pacotes, package-lock.json gerado; bindings e file-uri-to-path presentes) e `npm test` corre em Node puro no WSL.

## Correcao a auditoria M0
O preview webview da v3 ja tinha politica will-navigate (so file:// e localhost; externos abrem no browser) e permission handler a negar — o risco residual e menor que o registado no M0; mantem-se o endurecimento no M6 (Visual Intelligence).

## Evidencias
- Regressao v3: 26 PASS, 0 FAIL (node tests/run.js, Node 22 WSL).
- Testes novos M1: 12 PASS, 0 FAIL (tests/m1.js): paginacao (250 msgs), checkpoint 6 MB incluido + 8 MB em skipped com motivo, conflito por hash sem sobrescrita, escrita atomica sem residuos, ponte com prompt de 50000 chars intacto + dedup + sem .tmp.
- Sintaxe: node --check verde em main.js, preload.js, renderer/app.js e todos os core/* alterados.

## Limites honestos
- O validador R() protege as fronteiras do IPC, mas o renderer continua a conhecer caminhos (compatibilidade v3); a migracao total para IDs de projeto fica para o M2 (arquitetura), com a API nova em paralelo.
- Cancelar continua a ser ficheiro cancel/ + fim da espera; nao interrompe ferramentas remotas ja em execucao (limite do SDK, documentado).
- Nada disto esta ainda empacotado: corre na copia de trabalho; o app instalado continua a ser o v3.0.
