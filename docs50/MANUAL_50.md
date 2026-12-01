# MUSE STUDIO 5.0 ASCENSION — Manual rapido

O teu ambiente de desenvolvimento ligado a tua conta Muse atraves da ponte oficial (Gadget SDK). Sem APIs pagas, sem outros modelos: tudo o que a app "pensa" e a tua conta Muse a trabalhar nos teus ficheiros reais.

## Comecar
- Instalado em %LOCALAPPDATA%\Programs\Muse Studio Nexus (atalhos no Menu Iniciar e no Ambiente de Trabalho). A versao portatil corre de qualquer pasta.
- Os teus dados (projetos, sessoes, definicoes) vivem em %APPDATA%\muse-studio — sao os mesmos desde a v3; atualizar a app nunca os apaga.
- Na primeira execucao, um guia de 6 passos mostra o essencial (menu Ajuda > Guia de boas-vindas para rever).

## O dia a dia
- **Home (botao Inicio)**: cartoes dos projetos com tecnologia, atividade, miniatura, favoritos e etiquetas; painel global de tarefas; estado da ponte.
- **Menus**: Arquivo, Editar, Exibir (8 layouts prontos), Projeto, Agentes, Exportar, Ferramentas e Ajuda — tudo esta nos menus, com atalhos.
- **Criar projetos**: botao Novo projeto — 10 modelos reais (site, API Node sem dependencias, CLI, Python com teste, Electron, jogo HTML5, Godot, biblioteca, automacao), duplicar projetos, importar de um repositorio Git, excluir para a Lixeira com confirmacao do caminho exato.
- **Chat 3.0**: conversa com a Muse por projeto e sessao; sessoes organizadas em pastas; comandos com / (/checkpoint, /exportar, /tarefas, /resumo, /revisao, /testes); sugestoes em conversas novas; anexos de contexto; modo ecra inteiro.
- **Tarefas longas (Agentes > Centro de Tarefas ou Ctrl+Shift+A)**: divide um objetivo em etapas e a app envia-as uma a uma pela ponte, com resumo entre etapas, tentativas automaticas e registo de tudo na sessao. Limite honesto: cada etapa espera no maximo ~10 minutos (limite do CLI oficial).
- **Editor 3.0**: Monaco completo, abas fixadas, restaurar aba fechada (Ctrl+Shift+T), dividir, estrutura do ficheiro, acoes "pede a Muse" sobre a selecao, zoom (Ctrl+=/-/0), breadcrumbs. Explorador com arrastar-e-soltar, ordenacao e ficheiros ocultos.
- **Exportar (menu Exportar)**: ZIP do projeto sem segredos (com manifesto SHA-256), assets, conversas em MD/TXT/JSON/HTML; Build & Release com deteccao do tipo de projeto e artefactos validados.
- **Centro (Ctrl+J)**: agentes e papeis editaveis, memoria, skills (ativar/validar), **Extensoes** (instalar/exportar/remover .skill.zip e a **Skill Factory** para criar skills, ou pedir a Muse que as escreva), automacoes, testes e qualidade.
- **Game Studio**: importar sprites, pixel art com grelha e colisoes, mapas, "Saude do projeto" e "Exportar build jogavel".
- **Time Machine (Ferramentas)**: linha do tempo do projeto — checkpoints do Guardian restauraveis, commits Git com leitura de ficheiros em versoes antigas, builds e exportacoes.
- **Notificacoes (sino)**: conclusoes e bloqueios de tarefas longas, builds e exportacoes, mesmo estando noutro projeto.
- **Definicoes (engrenagem)**: pesquisa, tema claro/escuro, atalhos remapeaveis (paleta, centro, ficheiros, tarefas, exportar), exportar/importar definicoes, limpar dados de layout do projeto atual.
- **Diagnostico (Ferramentas)**: saude da app/ponte/dados e relatorio exportavel sem segredos.

## Atalhos principais
Ctrl+K paleta · Ctrl+J centro · Ctrl+P ficheiros · Ctrl+Shift+A tarefas · Ctrl+Shift+E exportar · Ctrl+Shift+T restaurar aba · Ctrl+S guardar · F11 foco (todos remapeaveis nas Definicoes).

## Limites honestos
- As respostas da ponte nao fazem streaming e cada envio espera ate ~600 s (limite do CLI musegadget); tarefas longas contornam isto por etapas, nao por magia.
- A app nao expoe nome de modelo nem contagem de tokens porque o SDK oficial nao os fornece.
- O executavel nao e assinado digitalmente: o SmartScreen pode avisar na primeira execucao (Mais informacoes > Executar mesmo assim).
- Automacoes e tarefas longas correm com a app aberta.
