# 5.0 — A8: Diagnostics Center, Time Machine e onboarding (2026-12-01)

## Diagnostics Center (menu Ferramentas / paleta)
- Agregado real via IPC diag-center: versao/plataforma/Electron/Node, memoria e uptime do processo, estado da ponte e do watcher (heartbeat), tamanho da BD, contagens (projetos, tarefas longas, exportacoes, builds, nao lidas), espaco em disco e ultimos erros da ponte (sem prompts nem conteudos).
- Acoes: exportar relatorio de diagnostico em JSON (declaradamente sem segredos), abrir a pasta de dados e a pasta da ponte.
- Correcao durante a verificacao: o cliente da ponte nao expoe watcherState() — o centro passou a derivar o estado do watcher de bridge.status() (heartbeat), que e a fonte real.

## Time Machine (menu Ferramentas / paleta, por projeto)
- Linha do tempo unificada: checkpoints do Guardian (com Restaurar protegido por checkpoint de seguranca automatico), commits Git (hash, data, assunto) com "ver o ficheiro ativo nesta versao" — le via git show, cria checkpoint antes e substitui com desfazer possivel — builds e exportacoes do projeto.
- Hashes validados por expressao regular; erros do git (codigo != 0) tratados explicitamente em vez de devolverem conteudo vazio.

## Onboarding interativo
- Guia de 6 passos com destaque visual dos elementos reais (menus, Inicio, composer, sino, definicoes), Anterior/Seguinte/Saltar, arranque automatico na primeira execucao e flag onboarded persistida; pode ser revisto no menu Ajuda e na paleta.

## Verificacao
- Suite: 306 PASS, 0 FAIL (297 + A8: 9), exit 0 — inclui roundtrip real de checkpoint (criar/restaurar) e git (log + show) em repositorio temporario.
- CDP na app real: o guia arrancou sozinho na primeira execucao e o Saltar gravou onboarded=1; o Diagnostics Center devolveu versao 5.0.0, ponte ativa, watcher idle, 5 projetos, ~30 GB livres e 90 MB de RAM; a Time Machine do Desafio A listou o build real do A3 (static-zip, codigo 0).
