# NEXUS 4.1 — N1: Guardian 2.0, relatorio de seguranca (2026-11-30)

## Corrigido nesta versao (com testes N1: 10/10)
1. RESTAURAR CHECKPOINTS era o elo mais fraco: o cpId vindo do renderer entrava em path.join sem validacao e os caminhos do manifesto (f.rel) eram usados crus para APAGAR e escrever ficheiros. Um manifesto adulterado podia apagar/escrever fora do projeto. Correcao: cpId validado por formato estrito; todos os caminhos do manifesto e da limpeza passam por resolveInside (validacao logica + realpath). Testes: traversal de cpId rejeitado; manifesto adulterado bloqueado sem tocar fora; restore legitimo continua a funcionar.
2. PONTE: getReply/taskStatus/cancelTask montavam caminhos com o taskId sem sanitizacao. Correcao: safeTaskId (formato estrito, sem '..').
3. SQLITE: adicionado busy_timeout=5000 e synchronous=NORMAL (WAL ja existia) — menos erros de concorrencia entre a app e tarefas em segundo plano.
4. SKILLS: scripts de skills PERSONALIZADAS executavam sem qualquer consentimento. Correcao: gate de confianca — skills incluidas na app correm normalmente; personalizadas exigem marcacao explicita de confianca (fluxo com confirmacao na interface; definicao skills_trusted). A instrucao da skill continua a ser apenas contexto para a Muse — nao e uma permissao aplicada; a permissao real e este gate + validacoes do nucleo.

## Verificado como ja correto (sem alteracao)
- Electron: contextIsolation=true, nodeIntegration=false, sandbox=true na janela principal; webview do preview com sandbox/contextIsolation e nodeIntegration=no, politica will-navigate restritiva e permissoes negadas.
- IPC: raizes/cwd do renderer validadas contra projetos registados (guardian, M1/M2); open-url so http/https; open-external so dentro de projetos.
- Ficheiros: resolveInside com realpath bloqueia symlinks/juncoes para fora (leitura E escrita — testado em N1); escrita atomica com conflito por hash (M1); checkpoints ignoram symlinks na recolha (Dirent sem follow).
- Ponte: escrita atomica tmp+rename e deduplicacao por fingerprint (M1); imagem de tarefas validada por resolveInside; autenticacao oficial por pareamento intacta; ponte nao expoe rede (ficheiros locais).
- Indice de contexto: segredos (.env, chaves, credentials) nunca indexados (M3, testado).
- Terminal/quality-run executam comandos do proprio utilizador na sua maquina — por desenho (e a funcao de um terminal); nao e uma fronteira de seguranca e esta documentado como tal.

## Riscos residuais declarados
- Corrida TOCTOU entre a validacao realpath e a escrita (janela milissegundos, atacante local com acesso a pasta do projeto — que ja tem acesso aos ficheiros).
- Scripts de skills confiaveis correm sem sandbox (Node completo): a confianca e uma decisao do utilizador, nao isolamento tecnico.
- A Muse (via ponte) trabalha com os privilegios da conta/sessao dela dentro da pasta do projeto indicada no contexto — e uma instrucao de contexto, nao uma prisao tecnica; a prisao tecnica aplica-se as operacoes da propria app.
- Executavel sem assinatura digital (SmartScreen).

## Testes
N1: 10/10 novos. Suite total: 141/141.
