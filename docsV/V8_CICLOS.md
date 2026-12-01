# V8 — Ciclos de design, Quality Lab e revisão independente

## Ciclos 1–4 (auditorias medidas, build de teste, 1484×881)
- **C1 Arquitetura**: auditoria geométrica em Home, editor, Definições, Hub e Export Center — zero overflow horizontal e zero corte de texto fora dos elementos virtuais internos do Monaco (por design).
- **C2 Design System**: sonda de cascata CSS (a mesma que expôs o `--radius-l` indefinido no V6).
- **C3 Refinamento**: paleta unificada (V5), marca antiga removida de artefactos visíveis (manifesto de exportação via brand.js, tour, notificações — diziam "5.0 ASCENSION").
- **C4 Experiência**: fluxo ponta a ponta real — editar → salvar (conteúdo confirmado no disco) → tarefa pela ponte com nonce STUDIOV-V8-56434 devolvido exato → Home. O ficheiro do projeto foi reposto. A exportação pela UI requer o diálogo nativo de salvar (sessão ativa); o núcleo do exportador está coberto pela suite.
- **Quality Lab**: docsV/quality-lab/index.html com capturas antes/depois existentes e as tabelas medidas. Capturas da build atual: pendentes (sessão do Windows hidden; captureScreenshot expira) — limitação registada, não disfarçada.

## Ciclo 5 — Revisão independente (sessão Muse separada, sem expectativa de aprovação)
Veredito do revisor: "a linguagem é sólida onde foi totalmente aplicada; o problema é a migração estar a ~70% — os 30% restantes são o que o utilizador vê o dia todo." Nove achados; triagem:

**Corrigidos e provados ao vivo:**
1. **Temas split-brain** — bloco OLED pré-V5 (linha 166, paleta antiga com texto #e8ecf4 e bolha navy) apagava o alinhamento do V5: removido; OLED agora computa --text #CCCCCC / --user-msg #0A0A0A. E os **presets de acento perdiam para os tokens** (só --accent2 mudava: pastas rosa com botão azul): presets movidos para tokens.css com especificidade superior — o acento guardado dele (rose) agora computa #E11D63 em toda a app. ("silver" fica nativo do tema pelo contraste do Light.)
2. **Árvore em Consolas + chips arco-íris + pastas em cor de acento**: fonte da interface, chips transparentes em --fg-secondary, pastas em --fg com peso 600 — provado por estilos computados.
3. **Altura mágica `calc(100vh - 91px)`**: substituída por flex (view-app em coluna, layout flex:1) — soma header+layout+status = 881 = altura da janela, diferença 0, robusta a qualquer tamanho de fonte.
6. **Chat meio-migrado**: gap 9px removido, mensagens do utilizador em linhas completas (align-self: stretch), rótulos TU/MUSE em --fg-secondary, código inline a 12px em var(--font-mono).
7. **Splash contra o guia de marca**: .boot-logo perdeu gradiente, sombra e pulso (computado: none/none/none) — o símbolo V fica sobre o fundo, como na Home.
8. **Hub com "muted" hardcoded por tema**: passa a var(--fg-secondary) em todos os temas.
9. **Amarelo de aviso = favorito**: favoritos passam a --fg-strong; o aviso fica para problemas/Git.

**Parcial:** (4) escala tipográfica — corrigido o pior (código do chat); a varredura total de meios-píxeis fica como dívida registada. (5) raios — diálogos/paleta/menus normalizados para os tokens (12px/9px fora de escala eliminados); pills/chips mantidos como padrão intencional.
**Adiado com razão:** (3, resto) fundir cabeçalho+menubar numa linha e remover o botão "Centro" — a estrutura de duas linhas foi a correção deliberada do V2 ao bug de transbordo do 5.0; a auditoria prova que nada fica inacessível. Fica para uma futura missão de chrome, não para o refinamento.

## Verificação
- Suite: 396/396 (12 novos testes em tests/v8.js, incl. contratos anti-regressão da marca e dos blocos removidos).
- Ao vivo: boot-logo limpo, acento rose computado, árvore em Segoe UI, layout flexível exato, OLED correto; tema reposto para o dele (claro) no fim.
