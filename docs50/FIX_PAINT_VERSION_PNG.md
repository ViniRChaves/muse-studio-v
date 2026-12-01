# Correcao 5.0.1 — Paint a pedir "version.png" (2026-12-01)

## Sintoma (reportado pelo utilizador com captura)
- Ao usar a app, o Paint abria com o erro: "C:\Users\<utilizador>\AppData\Local\Programs\Muse Studio Nexus\~version.png nao foi encontrado." Acontecia sempre.

## Causa raiz
- core/tools.js (Central de Ferramentas): para apresentar a versao de cada programa detetado, corria execFile(exe, ['--version']) sobre TODOS os executaveis — incluindo mspaint.exe. O Paint nao tem modo CLI: interpreta o argumento como um ficheiro para abrir ("--version" -> "version" + ".png"), com a pasta de trabalho da app (instalacao) como base. Resultado: Paint aberto com erro de ficheiro inexistente, em cada deteccao.
- Risco irmao: chrome.exe/edge.exe/cmd.exe tambem eram executados pela mesma sonda.

## Correcao
- Candidatos marcados com cli: true/false. So ferramentas CLI reais (powershell, wsl, python, node, git, ffmpeg, docker, code, godot, blender) sao executadas para sondar a versao; Paint, Chrome, Edge e CMD sao apenas detetados (presenca), com versao vazia.
- windowsHide: true em execFile (where e --version) e no spawn de launchTool.
- Extra: titulo da janela com projeto aberto dizia "MUSE STUDIO 4.0 NEXUS" — corrigido para 5.0 ASCENSION.

## Verificacao
- Suite: 316 PASS (314 + 2 de regressao), exit 0.
- Reproducao na build antiga: a deteccao fez o Paint arrancar (sonda de processos apanhou mspaint ativo).
- Build corrigida instalada (instalador exit 0; tools.js instalado com cli:false x4): deteccao devolve Paint presente sem o abrir (sonda de 60 s sem mspaint), node/git com versoes reais.
- Nota: as duas primeiras tentativas de instalacao falharam com exit 3 (ficheiros bloqueados por instancias da app ainda abertas) — resolvido fechando todas as instancias antes de instalar.
