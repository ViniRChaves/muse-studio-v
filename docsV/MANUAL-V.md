# Muse Studio V — Manual do usuário

**Muse Studio V** · *Develop without limits.* — o seu ambiente de desenvolvimento com a Muse como agente, pela ponte oficial (Gadget Link).

## Começar
- **Home**: Começar (Novo projeto, Abrir pasta, Importar do Git), Projetos recentes (lista compacta; menu de contexto com botão direito), Atividade (tarefas e estado da ponte) e Recursos.
- **Abrir um projeto**: clique num projeto recente ou use Arquivo → Abrir pasta. Fechar o projeto volta sempre à Home.

## Trabalhar
- **Explorador** (barra de atividades): arquivos com indicadores Git, menu de contexto completo, pesquisa rápida. As operações destrutivas pedem confirmação e passam pelo Guardian.
- **Editor** (Monaco): abas com fixar/sujo, breadcrumbs clicáveis, dividir, estrutura, pré-visualização Markdown e de página. O separador **Problemas** (painel inferior) lista os diagnósticos reais e salta para a linha.
- **Muse (painel direito)**: sessões por projeto, modos de trabalho (Chat, Code, Plan, Build, Deep Build, Game, Creative, Research, Audit, Depuração), comandos `/`, referências `@arquivo`, anexos de imagem. As respostas chegam completas no fim de cada tarefa (o SDK não expõe streaming nem métricas de tokens — a app nunca inventa esses dados).
- **Painel inferior**: Terminal (CMD/PowerShell/Bash, sem PTY completo), Problemas, Tarefas, Linha do tempo, Git, Servidor.
- **Barra de status**: ponte, projeto, Git (ramo e nº de alterações), tarefas ativas, erros/avisos, posição do cursor e linguagem — tudo dados reais, clicáveis.

## Personalizar
- **Temas**: Studio Dark, Studio Light, Studio Midnight, Studio OLED e Studio Custom (cor própria em Configurações → Aparência). O botão de tema na barra superior percorre os cinco.
- **Configurações** (estilo VS Code, com pesquisa e categorias): fontes, escala da interface (90–120%), densidade, posição do chat, atalhos remapeáveis, exportar/importar preferências (sem credenciais).
- **Layouts**: modos Agente/IDE/Preview/Game/Foco na barra de status; painéis redimensionáveis com estado guardado por projeto. Paleta de comandos: **Ctrl+K**; ir para arquivo: **Ctrl+P**.

## Centrais (menu Ferramentas / barra de atividades)
Agent Teams (papéis editáveis), Memória e Context Engine, Skills e Extensões (+ Skill Factory), Automações locais, Export Center e Build & Release (ZIP sem segredos, com manifesto), Quality Lab, Visual Intelligence, Performance Lab, Benchmark, Diagnóstico, Time Machine (checkpoints + Git) e Centro de Tarefas (incl. tarefas longas em etapas).

## Segurança e dados
- Os seus dados vivem em `%APPDATA%\muse-studio` (não na pasta de instalação) e são preservados em atualizações.
- A ponte Muse é local (ficheiros em `Desktop\Desktop\MUSE-STUDIO\bridge`), nunca exposta à internet. Nada de APIs pagas; a autenticação é a da sua conta Muse oficial.
- Exportações excluem segredos por padrão (.env, chaves, credenciais).

## Limitações conhecidas
- Sem streaming/tokens/modelo por tarefa (o SDK não expõe); tarefas limitadas a ~600 s por envio (tarefas longas avançam por etapas).
- Terminal sem PTY completo (comportamento de CMD/PowerShell/Bash por linha).
- Executável não assinado digitalmente (o SmartScreen pode pedir confirmação na primeira execução).
