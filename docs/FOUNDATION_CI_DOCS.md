# FOUNDATION — GitHub Actions CI e documentação (2026-12-01)

## CI (`.github/workflows/ci.yml`)
- Dois jobs, sem credenciais pessoais: **test-linux** (ubuntu-latest) e **test-windows** (windows-latest), Node 22, `npm ci` a partir do lockfile, verificação de sintaxe e `npm test`. O workflow de segredos (`secret-scan.yml`, gitleaks) já existia e mantém-se.
- A integração real com a Muse **não** corre no CI: é provada localmente pelo E2E (Quality Lab).

## Validação local do CI (antes de qualquer push)
A suite nunca tinha corrido em Node Windows. Simulação fiel no PC do utilizador (Node 22.14 Windows, módulos preparados com prebuilds win32):
1. `npm install` puro falhou nesta máquina por `node-gyp` sem Visual Studio (o prebuild do better-sqlite3 não foi descarregado neste ambiente). Nos runners do GitHub há VS e rede para os prebuilds; localmente usaram-se os módulos preparados `node_modules-win` (os mesmos da build). Limitação documentada em CONTRIBUTING.md — não escondida.
2. Com os módulos preparados, a suite Windows expôs 3 problemas reais de portabilidade, todos corrigidos sem enfraquecer asserções:
   - **m1**: dependia de `NEXUS_CP_MAX_FILE=7000000` no ambiente → novo runner `src/tests/run-all.js` define o default e `npm test` passa a ser idêntico nas duas plataformas.
   - **m2**: comandos POSIX (`$((6*7))`, `sleep`, SIGINT) → mesmos comportamentos verificados com a sintaxe da shell da plataforma; no Windows o interrupt usa o respawn, tal como o handler IPC real da app.
   - **f5**: comandos POSIX no PTY → equivalentes PowerShell no ConPTY (`SIZE=120x40` prova o resize); as 9 asserções mantêm-se.
   - **f3**: o musegadget falso é um script de shell e o watcher lança o binário por spawn direto → no Windows o ficheiro **não conta testes** e imprime um aviso explícito (o watcher corre em produção no ambiente Linux/WSL do SDK). Zero passes fingidos.
3. Resultado final medido: **Linux/WSL 528 PASS, 0 FAIL**; **Windows Node 514 PASS, 0 FAIL** (528 − 14 do F3, ignorado com aviso), ambos "SUITE COMPLETA", exit 0.

## Documentação
- `README.md` — reescrito em inglês (primário), fiel ao conteúdo português, atualizado para 6.1.0 / Electron 45.5.0 / 528 testes / PTY real / Guardian 2.0 / Time Machine 2.0 / Bridge 3.0 / idiomas.
- `README.pt-BR.md` — a versão portuguesa completa, com as mesmas atualizações.
- `CHANGELOG.md` — novo, com a entrada completa da 6.1.0 FOUNDATION e o histórico resumido das gerações.
- `SECURITY.md` — novo: canal de reporte e o modelo de segurança declarado com honestidade (inclui o que o Guardian não controla).
- `CONTRIBUTING.md` — novo: setup, testes (incl. a nota do F3 no Windows), regras de código (IDs persistidos, choke point IPC, choke de prosa pt-BR), build e PRs.
- `.gitignore` revisto nas fases anteriores (auditoria de privacidade).
