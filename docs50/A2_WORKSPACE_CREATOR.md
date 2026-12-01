# 5.0 — A2: Workspace Manager e Project Creator (2026-12-01)

## Entregue
- PROJECT CREATOR (core/templates.js): 10 modelos REAIS com ficheiros completos — vazio, site HTML/CSS/JS, API Node sem dependencias (com /api/health), CLI Node, Python (com teste), Electron (esqueleto real), jogo HTML5 (loop jogavel), Godot 4 (project.godot + cena), biblioteca JS (com teste), automacao Node. Nome sanitizado, recusa sobrescrever pastas, INSTRUCOES.md opcional, Git init opcional (Git for Windows presente: 2.56). Nenhuma dependencia instalada automaticamente — o modelo Electron diz explicitamente que npm install e acao do utilizador.
- Fluxo "Criar projeto com a Muse": checkbox + ideia; apos criar e abrir, a ideia e enviada como primeira tarefa real pela ponte (via sendChat existente, modo escolhido no assistente).
- Importar repositorio Git na Home: URL validada, git clone real com timeout, registo do projeto; erros do clone mostrados.
- WORKSPACE MANAGER: duplicar projeto (copia recursiva com exclusao de node_modules/.git/.nexus, contagem de ficheiros/bytes, recusa destino dentro da origem); excluir do disco = Lixeira do Windows (shell.trashItem) com modal que mostra o CAMINHO EXATO e guarda no processo principal (recusa caminhos curtos/home); tres acoes distintas nos cartoes: Arquivar, Remover dos recentes, Excluir do disco.
- Verificacoes de fecho REAIS (studio:project-close-checks): tarefas Muse em curso na ponte, alteracoes Git por commit (gitStatus real), n.o de checkpoints, servidor de desenvolvimento ativo — incluidos na confirmacao de fecho quando ha ficheiros nao guardados.
- Estado por projeto ja existente e confirmado: abas (tabs:<pid>), rascunhos (unsaved:<pid>:<rel>), sessoes e modos. Layout por projeto fica para o A5 (sistema de layouts).

## Verificacao
- Suite: 245 PASS, 0 FAIL (234 + A2: 11).
- App real via CDP: Creator lista 10 modelos; criacao de "A2 Prova Site" (site-html, Git ligado): 4 ficheiros em disco + .git presente; close-checks reais (gitDirty=5). Projeto de prova removido no fim (pasta apagada, registo retirado; BD voltou aos 5 projetos).
- Incidente de processo registado: na primeira tentativa de verificacao, uma instancia do Studio ainda corria e bloqueou a substituicao da pasta app no kit — a verificacao correu sobre a build antiga e falhou com honestidade (openCreator inexistente). Corrigido o procedimento (terminar instancias antes de substituir) e repetido com sucesso.
