# V0 — Auditoria, preservação e baseline (Muse Studio V)

Data: 2026-12-01. Versão de partida: 5.0.1 (instalada, com a correção do Paint).

## Preservação
- Backup verificável: ~/backups/muse-studio-v-pre-20261201/ (source.tar.gz + muse-studio.db consistente via cópia db+wal com wal_checkpoint; SHA256-MANIFEST.txt).
- BD preservada: 2 projetos (Projetinho, projeto-demo — após a limpeza feita pelo próprio utilizador), 28 definições.
- Nenhum identificador de instalação, diretório de dados ou nome de pacote foi alterado.

## Verificações
- Suite completa: 316 PASS, 0 FAIL (exit 0).
- Ponte oficial: heartbeat ativo (idle, v2); prova real com nonce STUDIOV-V0-99915 — resposta exata devolvida pela conta Muse em ~6 s (bridge/outbox task-mx49e29s-82a195, ok:true).
- Baseline: arranque interno registado 915 ms; BD 332 KB; pasta instalada 283 MB em disco (inclui ficheiros residuais de instalações sobrepostas — higiene de empacotamento a corrigir no V9).
- Capturas da versão atual: docsV/shots-v0/ (home.png, projeto.png, menu.png).

## Auditoria visual (problemas a resolver nos marcos V1–V7)
1. Cabeçalho congestionado: logótipo, separadores de modo, pílula da ponte, botões de layout, sino, definições e 8 menus de texto numa só linha (já transbordou a 1484 px na 5.0).
2. Sem Activity Bar nem arquitetura de workbench: a navegação está espalhada por botões no cabeçalho, separadores do painel esquerdo e o hub.
3. Emojis como ícones de interface (🦡 no arranque, 📌 nas abas fixadas, ★ nos favoritos) e ícones inconsistentes.
4. Botões e seletores HTML genéricos nas centrais, definições e diálogos; raios e sombras inconsistentes; Home baseada em cartões.
5. Apenas 2 temas (claro/escuro) com valores espalhados por style.css e estilos inline gerados no app.js — sem camada de tokens.
6. Português europeu em toda a interface (Ficheiros, Guardar, Ecrã, Definições) — varredura pt-BR no V7.
7. Marca inconsistente (NEXUS/ASCENSION) e versão repetida em vários sítios — fonte única de versão no V1.
8. Conceito de símbolo enviado pelo utilizador (V geométrico platina + segmento azul Studio Blue) registado como Conceito A do V1.

## Referências estudadas
- VS Code UX Guidelines (containers: Activity Bar, Primary/Secondary Sidebar, Editor, Panel, Status Bar) e a referência oficial de theme colors (tokens semânticos: focusBorder, foreground, disabledForeground, input.*, list.*, button.*, badge.*) — filosofia de tokens a adotar com nomes próprios.
