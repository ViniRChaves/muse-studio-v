# V6 — Centrais de ferramentas no Design System

## Entregue
- **Camada única para todas as centrais** (Centro/Hub com 7 separadores, Export Center + Build & Release, Centro de Tarefas, Criador de projetos, Diagnóstico, Time Machine, diálogos e tour): caixas com a superfície de painel por token, cabeçalho normalizado de 46 px, separadores em estilo painel (maiúsculas discretas, sublinhado em acento), títulos de secção uniformes, botões/campos/tabelas por tokens (primário em acento, perigo distinto, foco visível), cartas planas sem sombra e toasts por tokens. Nenhuma funcionalidade foi tocada — só a apresentação partilhada.
- **Correção real encontrada na verificação**: o token `--radius-l` era usado mas nunca tinha sido definido — as caixas resolviam o raio para 0 px (a regra antiga de 14 px não "revive" quando um var() é inválido). Definido `--radius-l: 8px` em tokens.css + teste de regressão.

## Verificação
- Suite: 373/373 (11 testes em tests/v6.js, incl. a regressão do radius).
- Ao vivo na build de teste: hub abre e os 7 separadores renderizam conteúdo real com projeto aberto (Agentes 759, Memória 153, Automações 203, Testes 158 caracteres — sem projeto, mostram o aviso correto de "abrir um projeto"); Export Center abre no separador Exportar; Centro de Diagnóstico abre com conteúdo; Centro de Tarefas abre; separador ativo com borda em cor de acento computada (#3B6FD4 no tema claro).
- Sonda CSS confirmou a cascata: a regra V6 vence a legada e `--bg-panel` (claro) = #F3F3F3 é a cor de painel dos tokens — a leitura inicial de "fundo errado" era a minha expectativa, não um defeito; o defeito real era só o raio, corrigido e provado (--radius-l = 8px ao vivo).
- Capturas de píxeis continuam pendentes (sessão do Windows hidden) — recaptura no V8.
