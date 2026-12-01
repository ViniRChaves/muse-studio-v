# V7 — pt-BR integral, acessibilidade e desempenho medido

## pt-BR (241 substituições em 19 ficheiros)
- Varridas as formas europeias em todo o texto visível (renderer, index, main e core): Ficheiro→Arquivo, Guardar→Salvar, Definições/definicoes→Configurações, Ecrã/ecra→Tela ("ecra inteiro"→"tela cheia"), Equipa→Equipe, Utilizador→Usuário, Registo→Registro, Grelha→Grade, Secção→Seção, monitorização→monitoramento, Repor→Restaurar, Saltar→Pular, imperativos na forma você (Selecione/Escolha/Clique), tua→sua.
- **Contratos preservados (lição registada)**: IDs persistidos NÃO são texto — o tipo de gatilho `ficheiro-alterado` (gravado nas automações do utilizador) e o ID de atalho `ficheiros` (gravado nas suas remapeações) mantêm a grafia original para sempre; só os rótulos visíveis traduziram (ex.: opção `value="ficheiro-alterado"` com rótulo "arquivo alterado (rel)"). A suite apanhou as duas violações durante a varredura (mensagem do Guardian em m2 e validação de gatilhos em n7) — corrigidas e agora cobertas por testes de contrato em tests/v7.js. Dois comentários descritivos corrompidos pela troca de imperativos ("nunca escolhe") foram repostos.

## Acessibilidade
- `:focus-visible` global com o token de foco (2 px) em botões, campos, links e elementos focáveis; `:focus` sem contorno mantém-se só fora do teclado.
- `@media (prefers-reduced-motion: reduce)` neutraliza transições/animações.
- aria-labels: o ciclo de atualização espelha `title`→`aria-label` em todos os botões com título (provado ao vivo: botão de definições com aria-label "Configurações").
- **Contraste WCAG calculado dos tokens** (teste permanente): texto principal sobre o editor — dark 10.26, light 16.48, midnight 10.98, oled 13.08 (forte até 21.0) — todos ≥ 4.5 com larga margem.

## Desempenho (medido, build de teste nas mesmas condições do V0)
- Arranque interno registado pela própria app: **818 ms** (baseline V0: 915 ms — mesma métrica, ~11% mais rápido).
- DOMContentLoaded da janela: 485 ms. Abertura de projeto até à árvore renderizada: 79 ms (projeto pequeno).
- Sem alegações além destas medições; capturas de píxeis continuam pendentes (sessão hidden) para o V8.

## Verificação
- Suite completa: ver commit (tests/v7.js: 11 testes — ausência de pt-PT fora dos IDs protegidos, contratos de IDs, foco, movimento reduzido, aria, contraste ×4 temas).
- Ao vivo: formulário de automações mostra valores-contrato com rótulos pt-BR; aria-label aplicado; startup_ms lido da BD.
