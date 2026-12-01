# Studio V — Design System (fundação, V1)

## Princípios
Precisão, consistência, densidade profissional, superfícies planas, divisórias de 1 px, azul discreto, zero decoração gratuita. Referência de arquitetura: VS Code (containers e tokens semânticos), sem copiar identidade.

## Tokens (src/renderer/tokens.css)
- Superfícies: --bg, --bg-titlebar, --bg-activitybar, --bg-sidebar, --bg-sidebar2, --bg-editor, --bg-panel, --bg-statusbar, --bg-menu, --bg-dialog, --bg-input, --bg-widget, --bg-hover, --bg-active, --bg-selection, abas ativa/inativa.
- Texto: --fg, --fg-strong, --fg-secondary, --fg-disabled, --fg-on-accent, --fg-link.
- Bordas/foco: --border, --border-subtle, --border-strong, --focus.
- Semânticas: --accent/--accent-hover/--accent-dim, --success, --warning, --error, --info; badges; scrollbars; sombra de diálogos (única sombra permitida).
- Métricas: escala de espaçamento 4 px (--sp-1..6), raios 3/5 px, alturas (título 38, estado 24, activity bar 48, abas 34, inputs 28), fontes UI 13 px / pequena 12 px.
- Temas: dark, light, midnight, oled completos; custom = base dark com --accent do utilizador. Aplicação: atributo data-theme em <html> (ligação no V2/V5).

## Componentes (a construir/migrar nos marcos V2–V6 sobre estes tokens)
Button (primário/secundário/ghost/destrutivo), IconButton, Input, Textarea, Select, Checkbox, Radio, Toggle, Dropdown, ContextMenu, Dialog, Tooltip, Tabs, Accordion, Badge, TreeView, Table, ProgressIndicator, Notification (toast discreto), CommandPalette, EmptyState, SplitPanel, StatusBar — todos com estados hover/active/focus-visible/disabled/loading/error e navegação por teclado.

## Ícones
Conjunto único em SVG inline (traço consistente, grelha 16/24) inspirado na disciplina dos Codicons (MIT) — sem emojis na interface. Ficheiros por extensão com cores discretas próprias.

## Regras
- Nenhum estilo inline novo nem valores mágicos: só tokens e a escala de 4 px.
- Sem cartões flutuantes nem sombras decorativas; elevação só em diálogos/menus (var --shadow).
- Contraste mínimo: texto principal ≥ 7:1 sobre o editor nos temas escuros; secundário ≥ 4.5:1.
