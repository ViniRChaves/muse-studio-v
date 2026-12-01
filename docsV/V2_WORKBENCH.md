# V2 — Workbench: barra de título, menus e Activity Bar

## Entregue
- **Barra de título**: símbolo V (sensível ao tema: platina no escuro, grafite no claro), "Muse Studio V" + chip discreto da versão técnica, separadores de projetos, estado da ponte, ícones SVG (diagnóstico, recolher, tema, sino, engrenagem) e **Command Center** centrado (abre a paleta, Ctrl+K). Mascote removido da interface.
- **Menus completos (9)**: Arquivo, Editar, Exibir, Projeto, Agentes, **Terminal** (novo), Ferramentas, Exportar, Ajuda — declarados na matriz (o splice de tempo de execução do Exportar foi eliminado). Todos os itens chamam funções reais; novidades funcionais: Salvar como… (implementado), Restaurar layout, Time Machine no menu Projeto, Centro de tarefas no Exibir/Agentes.
- **Activity Bar** (48 px, tokens): Início, Explorador, Pesquisa, Versões/Git, Agente (sessões), Agent Teams, Habilidades, Game Studio, Automações, Testes; em baixo: ponto de estado da ponte (verde/vermelho ao vivo), Configurações, Ajuda. Indicador de seleção em azul; sincronizada com os separadores da barra lateral e com abrir projeto/Home.
- **Barra de status** (nova, 24 px): estado da ponte ao vivo, projeto atual, tarefas ativas (contagem real via tasksGlobal), posição do cursor e linguagem do Monaco (eventos reais do editor), modos de layout realojados aqui.
- **Arranque**: ecrã de boot com o símbolo V, nome e slogan.
- **Ícones**: favores de projeto/sessão em estrela SVG; janela e instalador com o novo ícone (icon.png e nexus.ico substituídos mantendo os nomes/compatibilidade); título das janelas vem de core/brand.js (fonte única).

## Verificação
- Suite: 332/332 (316 anteriores + 16 novos do marco V2 em tests/v2.js). Contratos atualizados com registo: m7 (marca), n8 (marca/título), a9 (título da janela e LEIA-ME do build).
- Capturas reais da build de teste (pasta studio-v-test, sem tocar na instalação 5.0.1): docsV/shots-v2/ — Home, projeto aberto e menu Arquivo. Título da janela do SO: "Muse Studio V"; título com projeto: "Muse Studio V — Projetinho"; barra de status ao vivo: "Ponte Muse: ativa (idle)".
- Correção pós-captura: o corpo do V em platina era quase invisível no tema claro → passou a usar a cor de texto forte do tema.
