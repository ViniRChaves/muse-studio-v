# Auditoria de Privacidade e Segredos — 2026-12-01

Auditoria executada antes de qualquer divulgacao publica (FOUNDATION + pre-SHOWCASE). Nenhum valor de credencial e reproduzido neste documento.

## Metodo

- Gitleaks 8.21.2 (`--redact`): (a) historico Git local completo (50 commits, todos os refs); (b) arvore exata publicada no GitHub (snapshot de 221 ficheiros); (c) arvore de trabalho apos correcoes.
- Varreduras por padroes (formatos de token Muse/GitHub/OpenAI/Anthropic/Google/ngrok, JWT, chaves privadas, e-mails, IPs privados) sobre HEAD e sobre a arvore publicada.
- Inspecao de metadados: autores/committer de todos os commits locais e dos commits no GitHub; strings do instalador da release v6.0.0.
- Verificacao das definicoes do repositorio GitHub via API.

## Resultados

### Credenciais — NENHUMA encontrada

- Historico local (50 commits): 2 achados do Gitleaks, ambos a MESMA fixture de teste em `src/tests/n4.js` (valor falso plantado para provar que o motor de memoria recusa segredos). Nenhuma credencial real em qualquer commit, branch ou tag.
- Arvore publicada no GitHub: 1 achado — a mesma fixture.
- Tokens do Muse Gadget SDK (`mgst_`): zero ocorrencias em qualquer varredura.
- Instalador da release: sem cadeias pessoais embutidas.
- Conclusao: nenhuma credencial foi publicada; nao ha revogacao a fazer.

### Identificadores pessoais — encontrados e corrigidos no codigo

Publicados no commit unico do GitHub (c80d9027) e presentes no historico local:

1. `src/tests/v10.js` — literais reais (nome de utilizador local e fragmento do nome do dispositivo) dentro das assercoes de privacidade. CORRIGIDO: assercoes reescritas com padroes genericos (regex de caminhos de utilizador e de hostnames) + suporte a padroes privados num ficheiro local NAO rastreado (`private-patterns.local.json`, ignorado pelo Git).
2. `docs/M0_AUDIT.md` e `docs50/FIX_PAINT_VERSION_PNG.md` — caminhos pessoais absolutos em registos historicos. CORRIGIDO: utilizador substituido por `<utilizador>`.
3. `docs/FOUNDATION_BASELINE.md` (so local, branch foundation) — nome de utilizador. CORRIGIDO.

### Metadados de commits no GitHub — REQUER DECISAO

Os 2 commits publicos (semente + arvore) tem como autor/committer o e-mail pessoal do titular da conta, porque a API do GitHub aplicou o e-mail da conta quando a publicacao nao especificou identidade. Correcao futura: especificar sempre a identidade `users.noreply.github.com` nas publicacoes via API (adotado daqui em diante). A correcao do historico existente exige reescrita (recriar os 2 commits) — NAO executada; aguarda autorizacao especifica do titular.

### Higiene do repositorio local — corrigida

- `dist/` e `src/node_modules/` estavam rastreados apesar de constarem do `.gitignore` (builds e dependencias, incluindo um ZIP portatil antigo). Removidos do indice (`git rm --cached`); os ficheiros permanecem no disco. A arvore publicada no GitHub nunca conteve estes caminhos.
- `.gitignore` reforcado: .env e variantes (exceto .env.example), chaves/certificados, credenciais, tokens, cookies, bases SQLite, backups, logs, anexos, configuracoes locais, dados de execucao da ponte e relatorios de scanners.
- Autores dos commits locais: apenas `nexus@local` e o endereco `users.noreply.github.com` — nenhum e-mail pessoal no historico local.
- O unico e-mail de terceiro encontrado pertence ao autor publico de uma dependencia (better-sqlite3, em node_modules, nao publicado).

## Prevencao configurada

- GitHub Secret Scanning: ATIVO (verificado via API). Push Protection: ATIVO.
- `.gitleaks.toml` com as regras padrao + regra especifica para tokens `mgst_`.
- Workflow `.github/workflows/secret-scan.yml` (Gitleaks em push/PR).
- Hook local `scripts/git-hooks/pre-commit` (gitleaks staged + testes de privacidade v10); ativado neste clone via `core.hooksPath`.
- Testes de privacidade genericos (v10) na suite principal.

## Pendencias (decisao do titular)

1. Reescrita do historico publico para remover o e-mail pessoal dos metadados dos 2 commits (recomendado antes do SHOWCASE; alternativa: aceitar a exposicao do e-mail).
2. A republicacao das correcoes de ficheiros (v10/docs) no `main` pode ser feita ja como commit de correcao comum (sem reescrita), ou aguardar a publicacao FOUNDATION.
