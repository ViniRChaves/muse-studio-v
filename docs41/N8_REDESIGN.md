# NEXUS 4.1 — N8: Redesign premium e interfaces dedicadas (2026-12-01)

## O que mudou
- Marca 4.1 INTELLIGENCE (titulo, cabecalho, janela, pacote 4.1.0).
- CENTRO (Ctrl+J ou botao no cabecalho): interfaces DEDICADAS — a lacuna n.1 da auditoria N0 fica fechada. Seis separadores funcionais, todos com dados reais da app: Inicio inteligente (projetos + estado real do projeto aberto via Command Center), Agentes (13 papeis com relatorio, formulario do Autopilot 2.0, despacho, lista de tarefas com worktrees), Memoria (formulario, saude, projeto + global, marcar obsoleto), Skills (16 cartoes com categoria/dependencias, ativar, validar/testar com resultado), Automacoes (criar com formulario completo, ativar/desativar, apagar, aviso de execucao local) e Testes (Quality Lab com correr/historico + resumo do Benchmark).
- Barra lateral recolhivel (botao no cabecalho). Os modos de layout existentes (Agente/IDE/Preview/Game Studio/Foco), temas e acentos da 4.0 mantem-se.
- Sistema de design: reutiliza os tokens existentes (ver DESIGN_SYSTEM.md da 4.0); o Centro usa cartoes, grelha responsiva e pills coerentes com o resto.

## Ciclos de inspecao visual (3, com a app real via CDP)
- Ciclo 1: captura do ecra inicial da build 4.1 (docs41/shots/cycle1-home.png, vista pela Muse): ecra de boas-vindas limpo, marca 4.1 visivel, cartoes alinhados; observados texto secundario pequeno e subtitulo longo.
- Ciclo 2: sondas DOM via CDP a todos os separadores (checks.log): geometria correta, sem overflow horizontal, 6 separadores presentes; DETETADOS 2 problemas: (1) separador Skills bloqueado sem projeto aberto, embora as skills sejam globais; (2) texto .muted a 11px com contraste fraco no tema claro. Corrigidos: skills acessivel sem projeto; .muted do Centro a 12px e cores reforçadas por tema.
- Ciclo 3: build reconstruida e revalidada COM projeto aberto (checks2.log): Agentes com 13 cartoes de papeis e formulario do Autopilot; Memoria com formulario e saude; Skills com 16 cartoes; Automacoes com formulario e aviso local; Testes com Quality Lab e Benchmark (estados vazios honestos no projeto-demo); sem overflow em nenhum separador. Capturas completas em docs41/shots/.
- Nota honesta: as capturas dos ciclos 2/3 foram verificadas por sondas DOM quantitativas (contagens, geometria, overflow, amostras de texto) alem das capturas guardadas; a inspecao pixel a pixel final continua a ser tambem do utilizador no seu ecra.

## Testes
N8: 8/8. Suite total: 221/221. Uma assercao da suite M7 (marca) foi atualizada de 4.0 para 4.1 — alteracao de especificacao registada, como no N3.
