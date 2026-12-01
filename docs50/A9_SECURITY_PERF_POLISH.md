# 5.0 — A9: Seguranca, desempenho e polimento visual (2026-12-01)

## Auditoria de seguranca
- Renderer isolado nas DUAS janelas: contextIsolation: true, nodeIntegration: false, sandbox: true (verificado por teste).
- Superficies revistas: exportacao exclui segredos por padrao (SECRET_FILE: .env*, id_rsa/ed25519, .pem/.key/.p12/.pfx, credentials, .npmrc — provado no A3 e re-verificado aqui); git-file-at valida o hash (7-40 hex) antes de executar; instalacao de extensoes recusa path traversal (..) e caminhos fora da pasta; apagamento de projeto e de skills vai sempre para a Lixeira com guarda de caminho; diagnostico nao inclui prompts nem conteudos.
- Sem CSP adicionada: a app e local (ficheiros proprios + Monaco vendored) e uma CSP restritiva partiria estilos inline legitimos em dezenas de superficies; risco residual declarado em vez de uma falsa sensacao de protecao.
- O terminal local e as tarefas da ponte sao, por desenho, execucao local com a conta do utilizador — a fronteira de seguranca e a conta Muse e o Guardian (checkpoints), nao a app.

## Desempenho
- Pacote: 245 MB (baseline 4.1: ~284 MB) — o build passou a aparar os locales do Chromium para en-US e pt-BR (55 → 2 ficheiros, ~39 MB poupados) e o LEIA-ME foi atualizado para 5.0.
- Processo principal medido no Diagnostics Center: ~90 MB de RAM em repouso.
- Miniaturas da Home: a varredura de recurso (fallback) limita profundidade (2), salta node_modules/.git/dist e aceita imagens entre 20 KB e 3 MB — sem custo relevante no arranque da Home.

## Miniaturas da Home (adiadas desde o A1 — fechadas)
- O processo principal ja devolvia a captura mais recente (.nexus/captures) mas o renderer nunca a mostrava. Agora devolve thumbAbs: captura mais recente OU primeira imagem real do projeto; o cartao mostra-a quando existe (verificado: cartao Projetinho com a sua imagem carregada, 32x32 — e o minimo de 20 KB passou a evitar icones desfocados).

## Polimento visual — 3 ciclos com capturas reais
- Ciclo 1 (Home, tema claro): cartoes apertados e botao "Excluir do disco" a quebrar linha → Home mais larga (1240px, coluna de projetos 1.6fr) e botao "Excluir…" com titulo completo.
- Ciclo 2 (vista de projeto): BUG REAL — o cabecalho transbordava (1602px em 1484px) e os menus Exportar e Ajuda ficavam cortados/inacessiveis. Correcao CSS compacta (tabs de layout, pill da ponte com ellipsis, acoes e menus mais compactos ≤1620px, separadores de projeto limitados). Medicao apos a correcao: scrollWidth 1484 = clientWidth 1484; ultimo menu termina a 1474px.
- Ciclo 3 (Home, tema escuro): todos os 8 menus visiveis, cartoes legiveis, tema coerente; tema reposto para claro no fim (era a preferencia guardada dele).
- Extra: foco visivel (:focus-visible) em botoes e campos, elevacao ao passar o rato nos cartoes, gradiente subtil no topo da Home.

## Verificacao
- Suite: 314 PASS, 0 FAIL (306 + A9: 8), exit 0.
- Capturas reais analisadas neste marco (Home claro, projeto, Home escuro) + sondas DOM quantitativas para o transbordo do cabecalho.
