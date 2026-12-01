# Muse Studio V — Changelog (versão técnica 6.0.0)

Sucessor do Muse Studio 5.0 ASCENSION. NEXUS/ASCENSION/INTELLIGENCE aposentados como marcas de interface (mantidos no histórico).

## Identidade
- Nome oficial **Muse Studio V** (compacto: Studio V), slogan *Develop without limits.*
- Símbolo V original (geometria 64, cunha azul Studio Blue), kit completo em `branding/` (SVG, PNG 16–512, ICO, lockups, manual de marca). Fonte única de versão: `core/brand.js`.

## Design System "Studio V"
- Tokens semânticos completos e **5 temas** aplicados a toda a aplicação (incl. Monaco): Dark, Light, Midnight, OLED, Custom (cor personalizada).
- Workbench: barra de título, 9 menus profissionais, Activity Bar, barra de status com dados reais, Command Center (Ctrl+K).
- Home reconstruída (listas compactas, sem cartões com sombras), Definições estilo VS Code com categorias e pesquisa, centrais de ferramentas uniformizadas.
- Editor: abas profissionais, breadcrumbs, **separador Problemas** com marcadores reais do Monaco, decorações Git do `git status` na árvore e na barra de status.
- Chat plano por tokens; ícones SVG em toda a interface (sem emojis de UI).

## Correções herdadas e da revisão
- 5.0.1: Central de Ferramentas já não executa programas GUI com `--version` (erro do Paint "version.png").
- Revisão independente (V8): bloco OLED antigo removido, presets de acento aplicados por inteiro, árvore sem fonte mono/chips arco-íris, splash sem gradiente, layout flexível sem altura mágica, favoritos sem amarelo de aviso.

## pt-BR e acessibilidade
- Varredura integral para português do Brasil (241 substituições; IDs persistidos preservados como contratos).
- Foco visível, movimento reduzido respeitado, aria-labels, contraste WCAG medido 10.3–21.0 nos 4 temas base.

## Desempenho
- Arranque interno: 818 ms (baseline pré-V: 915 ms, mesma métrica).

## Limitações
- Sem streaming/métricas do SDK; ~600 s por envio à ponte; terminal sem PTY; executável não assinado.

## Atualização pós-entrega (2026-12-01)
- **F11 = tela cheia nativa** da janela (Electron), também no menu Exibir — substitui o fullscreen de elemento.
- **Atalhos de editor estilo VS Code**: Ctrl+Shift+U maiúsculas, Ctrl+U minúsculas, Alt+J juntar linhas, Ctrl+Shift+D duplicar linha, ordenar linhas e remover espaços finais (menu de contexto/F1 do Monaco), documentados em Ajuda → Atalhos.
- Código sem dados pessoais: removidos nome de dispositivo e caminhos absolutos do autor (contexto do agente e ferramentas de desenvolvimento parametrizadas por ambiente).
- Monaco 0.45 (MIT): o repositório indica o passo único para o obter do pacote oficial no npm; `bridge/` traz o watcher + arranque.
- Suite: 403/403.
