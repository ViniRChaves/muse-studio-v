# NEXUS 4.0 — M4: Skill Engine (2026-11-30)

## Desenho
Skills sao diretorios <skills>/<id>/SKILL.md (frontmatter: name, description, version, permissions; corpo: instrucoes) + scripts/ opcionais em Node puro. Sem dependencias pagas nem servicos externos.

## Incluido e verificado
- 16 skills incluidas: web-dev, browser-test, game-2d, pixel-art, image-tools, sprites-anim, audio-webaudio, ffmpeg-video, docs, data-analysis, research, git-flow, windows-packaging, project-diagnosis, code-review, quality-tests.
- As instrucoes das skills ATIVAS (definicao skills_active) sao anexadas ao contexto real das tarefas em studio:chat-send, com orcamento explicito de 10000 caracteres e estatisticas (skillsUsed).
- 4 scripts reais executaveis pelo motor (spawn com timeout, saida limitada, cwd = pasta do projeto validada por ID): csv-stats.js (estatisticas de CSV), diagnosticar.js (inventario do projeto), gerar-textura.js (PNG procedural com zlib+CRC proprios, seed reproduzivel), verificar.js (disponibilidade do FFmpeg).
- Historico de execucoes em SQLite (skill_runs) com skill, script, projeto, ok e resumo.
- Instalacao de skills personalizadas com validacao de ID e rejeicao de duplicadas; IDs/scripts com travessia de caminho sao rejeitados por expressao regular estrita.
- UI na paleta: ver/ativar/desativar, executar script, historico.

## Evidencias
- Testes M4: 14/14 PASS (catalogo >=15 com metadados, parse, contexto incluido/excluido, csv com medias exatas 20.0000/4.0000, PNG com assinatura valida, diagnostico, ffmpeg sem crash, travessias rejeitadas, historico, instalacao e duplicada).
- Total acumulado: 85/85.

## Limites honestos
- A Muse recebe as instrucoes das skills no contexto da tarefa (mecanismo real disponivel via ponte); nao ha invocacao de ferramentas proprietarias — os scripts correm localmente pelo Studio quando o utilizador (ou fluxos futuros do Autopilot) os executa.
- Scripts de skills personalizadas instaladas pelo utilizador sao codigo do proprio utilizador; o motor limita identificadores, tempo e saida, mas nao faz sandbox de codigo — registado como decisao consciente.
