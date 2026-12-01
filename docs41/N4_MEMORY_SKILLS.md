# NEXUS 4.1 — N4: Memory Engine 2.0 e Skill Engine 2.0 (2026-11-30)

## Memory Engine 2.0 (core/context-engine.js)
- Memoria GLOBAL (project_id 0): convencoes validas para todos os projetos entram no contexto numa seccao propria identificada; a inclusao e uma definicao (memory via contexto, ligada por omissao no nucleo).
- Deduplicacao: duplicados exatos (titulo+corpo normalizados) e quase-duplicados (Jaccard >= 0.85 no mesmo tipo) nao criam registos novos — devolvem o existente assinalado.
- Substituicao com rasto: uma decisao/convencao/objetivo novo com o mesmo titulo marca o anterior como OBSOLETO com superseded_by — obsoletos nunca entram no contexto nem nas listas ativas, mas ficam consultaveis no relatorio de saude.
- Fontes: cada registo guarda a origem (source: utilizador por omissao).
- Segredos: addMemory RECUSA conteudo com padrao de credencial (api key, password, chave privada) — coerente com a regra do indice (segredos nunca indexados).
- Saude da memoria: totais, ativas/obsoletas/globais, por tipo e titulos repetidos para revisao manual; comando para marcar obsoleto.
- Seguranca de contexto: instrucoes vindas de ficheiros do projeto (AGENTS.md) e da memoria sao CONTEUDO para a Muse, nao comandos da app — as permissoes reais continuam no Guardian (N1); esta distincao esta escrita aqui e no relatorio de seguranca.

## Skill Engine 2.0 (core/skills.js)
- Manifesto completo: categoria (todas as 16 classificadas), dependencias declaradas (game-2d -> pixel-art + audio-webaudio; sprites-anim -> pixel-art; ffmpeg-video -> image-tools), autor, origem (incluida vs personalizada — gate de confianca do N1).
- validateSkill: descricao, permissoes declaradas e dependencias existentes.
- testSkill: valida o manifesto e executa scripts/selftest.js quando existe; sem autoteste, declara-o (nunca simula um passe). data-analysis tem autoteste real (valida o csv-stats).
- suggestSkills: sugestao por sobreposicao de palavras-chave com nome/descricao/categoria — usada na paleta ("Skills: sugerir para uma tarefa").
- Novas ferramentas executaveis reais: csv-to-json (converte CSV para JSON com tipos numericos) e png-info (le dimensoes reais do cabecalho IHDR de um PNG).

## Testes
N4: 13/13. Suite total: 181/181.

## Errata (mesma noite)
O commit inicial do N4 foi gravado com a contagem 181/181 antes de a correcao de um teste ser aplicada: na realidade havia 1 falha (expressao regular do teste png-info esperava espaco apos dois-pontos que o JSON compacto nao tem — a ferramenta estava correta). Corrigido e re-verificado: 181/181 reais.
