# V3 — Home "Welcome to Studio V" e projetos

## Entregue
- **Home reconstruída**: símbolo V + "Welcome to Muse Studio V" + slogan; texto de introdução em pt-BR; layout em duas colunas planas (sem cartões com sombras): **Começar** (ações como linhas: Novo projeto…, Abrir pasta…, Importar repositório Git…), **Projetos recentes**, **Atividade** (tarefas em curso reais + estado da ponte + diagnóstico) e **Recursos** (Guia de boas-vindas, Atalhos, Centro de ferramentas, Manual rápido — ligados às funções reais, reutilizando os itens do menu Ajuda).
- **Projetos em lista compacta (novo padrão)**: linha com favorito (estrela SVG), nome, caminho, tecnologia detetada, última atividade e selo de tarefas em curso; divisórias discretas e hover por tokens. O modo grade continua disponível no alternador (cartões agora planos, sem sombra).
- **Ações destrutivas só no menu de contexto**: botão ··· e clique-direito na linha abrem o menu (Abrir, Etiquetas…, Duplicar…, Arquivar, Remover dos recentes…, Excluir do disco… em vermelho), com fecho ao clicar fora. Os botões inline de excluir/remover desapareceram das linhas e dos cartões.
- IDs funcionais todos preservados (home-search/sort/view, btn-open-folder/new-proj/import-git, recent-list, home-tasks, welcome-bridge, btn-wdiag) — nenhuma ligação existente quebrou.

## Verificação
- Suite: 342/342 (10 novos testes do marco em tests/v3.js).
- Build de teste ao vivo (DOM): 2 linhas de projeto, 0 cartões em modo lista, título e ponte corretos; menu de contexto abre com os 6 itens (destrutivo marcado) e fecha ao clicar fora; botões de Recursos presentes e ligados.
- **Limitação registada**: as capturas de píxeis da nova Home ficaram pendentes — a sessão do Windows está com visibilityState "hidden" (PC aparentemente bloqueado/inativo desde ~02:47), o que bloqueia Page.captureScreenshot embora a app responda a avaliações. As capturas serão refeitas nos ciclos visuais do V8 (ou assim que o PC estiver ativo).
