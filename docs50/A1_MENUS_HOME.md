# 5.0 — A1: Menus, Home 2.0 e navegacao (2026-12-01)

## Entregue
- BARRA DE MENUS profissional no cabecalho (7 menus): Arquivo, Editar, Exibir, Projeto, Agentes, Ferramentas, Ajuda. Cada item executa uma funcao real existente (guardar, formatar, localizar/substituir via acoes do Monaco, modos de layout, Centro, checkpoints, diagnostico, sair, nova janela...). Estados por contexto: itens que precisam de projeto/ficheiro ficam DESATIVADOS sem projeto (verificado ao vivo: menu Projeto com 10/10 desativados na Home). Atalhos exibidos; Alt+A/E/X/P/G/F/J abre os menus; Esc/clique fora fecha. O menu Exportar chega com o Export Center no A3 (la faz sentido; aqui seria decorativo).
- Nova janela real (IPC studio:new-window): segunda janela Electron com estado de interface proprio, mesma BD/ponte (partilha de dados declarada; o watcher continua sob a janela principal).
- HOME 2.0: cartoes de projeto com nome, caminho, tecnologia detectada (analise real), n.o de ficheiros, ultima atividade real (mensagens/aberturas), tarefas ativas por projeto, etiquetas editaveis; secoes Favoritos / Projetos / Arquivados; pesquisa com debounce, ordenacao (recentes/nome/atividade), vista grelha/lista; painel de tarefas ativas globais; estado da ponte. Colunas aditivas em projects: favorite, archived, tags, last_opened (nunca destrutivo).
- Botao Home permanente (⌂ Inicio) e goHome() com protecao: ficheiros nao guardados pedem confirmacao e o texto fica como rascunho recuperavel (mecanismo existente); tarefas Muse em curso continuam na ponte (declarado na confirmacao). Fechar projeto != apagar ficheiros: remover dos recentes e arquivar mantem tudo em disco (textos explicitos).
- Rebranding para 5.0.0 / 5.0 ASCENSION (pacote, titulo, cabecalho; testes M7/N8 atualizados como alteracao de especificacao).

## Verificacao
- Suite: 234 PASS, 0 FAIL (224 + A1: 10).
- App real via CDP: titulo 5.0; 7 menus; Home com os 5 projetos reais; menu Projeto desativado sem contexto; abrir projeto por cartao; voltar a Home pelo botao.

## Notas honestas
- Thumbnails reais dos projetos: adiadas (servir a captura de .nexus/captures ao renderer fica para o polimento A9).
- Importar repositorio Git e Project Creator guiado: A2, como planeado.
