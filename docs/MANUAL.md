# MUSE STUDIO 4.0 NEXUS — Manual do utilizador

## O que e
Ambiente de desenvolvimento agentico que usa a TUA conta Muse (via ponte oficial Gadget SDK) para programar contigo: chat com a Muse sobre o projeto aberto, editor Monaco, terminal persistente, memoria de projeto, skills, equipas de agentes e autopilot. Sem APIs pagas nem servicos externos de inferencia.

## Instalar
1. Abre "Instalar Muse Studio Nexus.exe" (esta ao lado da pasta App).
2. Carrega em Instalar. Fica em %LOCALAPPDATA%\Programs\Muse Studio Nexus, com atalhos no Ambiente de Trabalho e no Menu Iniciar.
3. Os teus projetos/sessoes da v3 aparecem automaticamente (mesma pasta de dados). Nao executes a v3 e a v4 ao mesmo tempo.
4. Primeira execucao: o SmartScreen pode avisar (o executavel nao tem assinatura digital) — "Mais informacoes" > "Executar mesmo assim".
Versao portatil: descompacta Muse-Studio-Nexus-4.0-portable.zip e executa "Muse Studio.exe".

## Fluxo diario
- Abre um projeto na barra lateral. O explorador carrega pasta a pasta (sem limites).
- Chat: escreve o pedido; a Muse trabalha na pasta do projeto com checkpoint automatico antes de cada tarefa. Prompts ate 120 000 caracteres (o limite e explicito, nunca corta em silencio). Timeout das tarefas: definicao task_timeout_sec (padrao 1800s).
- Terminal: separadores com shell vivo (cwd e variaveis persistem; Ctrl+C interrompe o comando sem matar a sessao). Sem PTY: programas de ecra inteiro (vim/top) nao funcionam — usa comandos por linha, REPLs e servidores de desenvolvimento.
- Paleta de comandos (Ctrl+K ou botao): memoria do projeto, skills, equipa, autopilot, qualidade, capturas, temas.

## Context Engine
- "Contexto: indexar projeto" cria o indice de pesquisa (os teus segredos — .env, chaves — nunca sao indexados). A indexacao automatica corre em segundo plano (definicao ctx_auto_index).
- Memoria estruturada: regista decisoes/convencoes/problemas; sao injetadas nas tarefas seguintes junto com excertos relevantes e o AGENTS.md, num orcamento explicito de 12 000 caracteres (ves as estatisticas apos enviar).

## Skills
16 skills incluidas; ativa/desativa na paleta. As instrucoes das ativas vao no contexto das tarefas. 4 trazem scripts reais executaveis (estatisticas CSV, diagnostico, gerar textura PNG, verificar FFmpeg) com historico de execucoes. Podes instalar skills tuas (pasta com SKILL.md).

## Equipa de agentes e Autopilot
- Papeis (Architect, Developer, QA, ...) sao sessoes Muse reais e independentes. Cria tarefas no quadro, declara ficheiros para evitar edicoes simultaneas no mesmo ficheiro, e despacha.
- Autopilot: da-lhe um objetivo e ele cria um plano de 10 etapas em cadeia com papeis, retentativas e pausa/retomar. Tarefas interrompidas sao retomadas pelo identificador da ponte — nunca reenviadas.

## Visual e jogos
- Preview com consola visivel; "Visual: capturar" guarda capturas reais em .nexus/captures; "capturar e enviar a Muse" pede analise da imagem e correcoes.
- Game Studio: galeria de assets, animacao de spritesheets e editor de pixel art com 2 camadas, balde de preenchimento, desfazer/refazer, frames e exportacao de spritesheet PNG + JSON.

## Quality Lab
Deteta e executa os testes do projeto com registo (Quality Lab na paleta); falhas apos sucessos do mesmo comando sao marcadas como REGRESSAO.

## Definicoes uteis
task_timeout_sec, teams_max_parallel (padrao 2), ctx_auto_index, ctx_diary_auto, wsl_distro, skills_active, theme/accent (dark/light/OLED + 5 acentos).

## Limitacoes conhecidas (honestas)
- A ponte nao expoe contagem de tokens, nome do modelo nem streaming: a interface nao mostra esses dados porque nao existem na fonte.
- Cancelar uma tarefa nao garante interromper ferramentas remotas ja em execucao (limite do SDK).
- Comparacao de capturas e por hash/dimensoes (sem diff por pixel).
- Scripts de skills do utilizador correm sem sandbox (sao o teu proprio codigo), com timeout e limites de saida.
