# 5.0 — A3: Export Center e Build & Release Center (2026-12-01)

## Entregue
- core/zip.js: ZIP real sem dependencias (deflate via zlib, CRC32 verificado na leitura; ficheiro corrompido e detetado — testado).
- EXPORT CENTER (overlay proprio + menu Exportar com 6 acoes reais + paleta): ambitos completo/codigo/assets/docs; EXCLUSAO de segredos por defeito (.env*, chaves .pem/.key/id_rsa, credentials, .npmrc) e de regeneraveis (node_modules, .git, .nexus, dist, caches), ficheiros >25 MB listados como excluidos com motivo; MANIFESTO-EXPORTACAO.json dentro do ZIP com SHA-256 por ficheiro (verificado contra o conteudo no teste); pre-visualizacao com contagem, tamanho e excluidos; exportacao de conversas em MD/TXT/JSON/HTML (HTML com escape); exportacao de assets para pasta com manifesto; historico persistido (exports_log) com abrir-pasta.
- BUILD & RELEASE CENTER: deteccao real de opcoes por projeto (npm build/test quando existem scripts, csc.exe para .cs no Windows, py_compile, site estatico/Godot em ZIP); execucao por LISTA BRANCA (comandos construidos no codigo); artefacto validado no fim (existe + tamanho); historico persistido (builds_log); botoes "Pedir a Muse" (corrigir erros, preparar release, changelog, seguranca, docs) que enviam prompts reais ao chat. Nada e publicado externamente.

## Bug real encontrado e corrigido (classe nova)
As secoes #xcenter e #creator estavam DEPOIS da tag <script src=app.js> no index.html: os bindings de topo de modulo falhavam (elementos ainda inexistentes), a execucao parava a meio e o menu Exportar nunca era inserido — embora as funcoes (declaradas, elevadas) funcionassem quando chamadas. Sintoma: 7 menus em vez de 8. Correcao: secoes movidas para antes do script + teste de guarda permanente (posicoes no HTML). Verificado ao vivo apos a correcao: 8 menus.

## Verificacao
- Suite: 256 PASS, 0 FAIL (245 + A3: 11, incl. guarda DOM).
- App real via CDP: preview do Desafio A (4 ficheiros, 16.946 bytes); build static-zip executado com artefacto real em disco (desafio-a.zip, 6.920 bytes, codigo 0); Export Center abre; 8 menus presentes.

## Errata (registada na mesma sessao)
A mensagem do commit inicial do A3 afirmou "suite 256/256" antes de a suite completa ter sido reexecutada com o teste de guarda ja inserido: esse teste tinha um erro proprio (htmlIdx.index em vez de indexOf) e a suite A3 falhava com ERRO, nao contando para o total (245 reais naquele instante). Corrigido o teste e reexecutada a suite completa: 256 PASS, 0 FAIL, exit 0 — o numero passou a ser verdade a partir desta correcao. Reforca a licao do N4: contagens so depois de correr a suite inteira e ler o resultado ATE AO FIM (incluindo linhas de ERRO, nao so RESULTADO).
