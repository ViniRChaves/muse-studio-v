# 5.0 — A7: Extension Manager, Skill Factory, Agent Teams e Game Studio 4.0 (2026-12-01)

## Extension Manager (novo separador no Centro)
- core/extensions.js: instalar extensoes a partir de ZIP (extracao em memoria com CRC verificado via core/zip; SKILL.md obrigatorio; id saneado a partir do manifesto; recusa sobrescrever; protecao contra caminhos que escapem da pasta), exportar uma skill como .skill.zip, tamanho real no disco por extensao e remocao para a Lixeira do Windows.
- A lista mostra versao, categoria, autor, estado de confianca e tamanho; ativar/desativar continua no separador Skills (sem duplicar controlos).

## Skill Factory (no mesmo separador)
- Formulario completo (nome, descricao, categoria, permissoes, instrucoes Markdown, script opcional via core) que cria a pasta da skill com frontmatter no formato do motor e valida de imediato, mostrando o resultado.
- "Pedir a Muse para escrever esta skill": compoe o pedido estruturado e envia-o na sessao atual — a skill continua a ser da autoria da conta Muse do utilizador.

## Agent Teams
- O motor ja tinha criacao de papeis por IPC sem interface; agora os cartoes de papel tem "Editar instrucoes" (modal com as instrucoes atuais, guardadas como personalizadas) e existe formulario para criar papeis novos — os 13 papeis base passam a ser ajustaveis sem tocar em codigo.

## Game Studio 4.0
- core/gamestudio.gameHealth: deteccao de motor (Godot/HTML5/Node), contagem de ficheiros e bytes, assets por tipo (imagens, audio, codigo, cenas/dados) e avisos estruturais (motor desconhecido, entrada em falta, sem assets).
- Botoes novos na barra do Game Studio: "Saude do projeto" (relatorio no painel de detalhe) e "Exportar build jogavel" (usa as opcoes reais de build static-zip/godot-pack do Build Center, com notificacao registada).

## Verificacao
- Suite: 297 PASS, 0 FAIL (287 + A7: 10), exit 0 — inclui ciclo completo criar → exportar → apagar → instalar do ZIP → recusas (duplicada e ZIP sem SKILL.md).
- CDP na app real: separador Extensoes renderiza com a Skill Factory; skill de prova criada e validada (listada com tamanho), exportada (271 bytes), removida; saude do Desafio B devolveu motor HTML5 com 3 ficheiros e 1 aviso real. (A primeira sondagem falhou por um \n literal numa string de teste CDP — corrigido; a funcionalidade estava certa.)
