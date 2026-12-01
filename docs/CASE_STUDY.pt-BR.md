# Case Study — Muse Studio V

**Construir um workspace para a era dos agentes**

> Sou Vinícius, um construtor do Brasil. Criei o Muse Studio V para explorar uma questão: o que acontece quando o workspace deixa de ser apenas um editor e passa a ser um ambiente onde um desenvolvedor e um agente de IA podem construir juntos — com memória, controlo e um histórico real de tudo o que foi feito? Este projeto foi desenvolvido em colaboração com a IA da Muse e é uma experiência independente sobre o futuro do desenvolvimento com agentes.

Também publicado no website: [Case Study (PT)](https://vinirchaves.github.io/muse-studio-v/pt/case-study/) · [English version](CASE_STUDY.md)

## Origem — Onde tudo começou

O Muse Studio V nasceu de uma frustração diária. Trabalhar com um agente de IA significava viver entre dois mundos: uma janela de chat que entendia intenções mas não via o projeto, e um editor que via todos os arquivos mas não se lembrava de nada. Mover contexto entre os dois — à mão, o dia inteiro — era o verdadeiro trabalho escondido dentro do trabalho.

O projeto cresceu em público, versão após versão: primeiro um núcleo de editor, depois memória de projeto, depois a ligação ao agente, depois os sistemas de controlo. A versão atual, 6.1.0 (FOUNDATION), é a consolidação desse caminho — o momento em que a experiência deixou de ser uma coleção de funcionalidades e se tornou um workspace governado.

## Problema e hipótese — O agente não é a parte difícil

**O problema.** Os agentes já escrevem código plausível. O que lhes falta na maioria dos cenários é um lugar: arquivos partilhados, memória partilhada, permissões explícitas e um histórico confiável das suas ações. Sem um lugar, cada sessão começa do zero e cada alteração é um ato de fé.

**A hipótese.** Se o próprio workspace fornecer memória, permissões e histórico — se o agente trabalhar dentro do mesmo ambiente governado que o desenvolvedor — então a colaboração deixa de ser uma sequência de prompts colados e torna-se uma prática contínua e auditável. O Muse Studio V é essa hipótese, construída.

## Processo — Como foi construído

O produto foi construído da forma que propõe funcionar: um humano a definir direção, restrições e critérios de aceitação, e um agente de IA — a Muse, através da própria conta do autor — a implementar, testar e documentar dentro do próprio workspace. Cada marco foi entregue como uma build instalada e funcional, cada um com uma suite de testes contada: a geração do editor fechou com 403 testes a passar; a consolidação FOUNDATION fechou com **570 testes a passar**, zero falhas, em 44 arquivos de teste.

Duas regras governaram todo o processo. Primeira: **nada de funcionalidade simulada** — cada botão faz o que diz, contra o sistema real, ou não é lançado. Segunda: **nenhuma afirmação sem evidência** — as funcionalidades são descritas pelo que foi medido, e os limites ficam escritos ao lado das funcionalidades que limitam.

A fase FOUNDATION endureceu a base: o runtime passou do Electron 33, em fim de vida, para o Electron 45.5.0; as permissões foram reconstruídas como Guardian 2.0; os checkpoints tornaram-se a Time Machine 2.0; a ponte Muse foi reescrita como versão 3, com recuperação de falhas; o terminal tornou-se um PTY real; e a interface ganhou inglês e espanhol ao lado do PT-BR — sem traduzir um único identificador persistido.

## Arquitetura — Arquivos locais, SDK oficial, a tua conta

```
Tu
 ↕
Muse Studio V  (editor · memória · Guardian · Time Machine)
 ↕  arquivos locais, só na tua máquina
Ponte local  (um pequeno processo watcher numa pasta que tu controlas)
 ↕
Muse Gadget SDK oficial
 ↕
A tua própria conta Muse
```

A integração evita deliberadamente todos os atalhos: nada de APIs não oficiais, nada de extração de cookies do navegador, nada de automação da interface web da Muse, nada de tokens embutidos, nada de inferência de modelo local. A ponte é uma pasta de arquivos inspecionáveis. A aplicação guarda projetos e conversas numa base de dados local, dentro do perfil do usuário. Esta arquitetura é mais lenta de construir do que os atalhos — e é exatamente esse o ponto: a ligação é legítima, inspecionável e revogável.

Os termos do Muse Gadget SDK são respeitados tal como estão escritos: o SDK é usado pessoalmente, com a própria conta do usuário; não é apresentado como plataforma de desenvolvimento; nada no produto sugere que a Meta o construiu ou endossa; e nenhum token é alguma vez distribuído. O projeto afirma com clareza que a integração é experimental — porque o próprio SDK diz que não é um produto suportado.

## Decisões de segurança

### Guardian: permissões com um âmbito honesto

Cada operação que a interface pode executar no sistema passa por um único ponto de estrangulamento, onde um mapa de capacidades decide o que cada ação exige — ler, escrever, apagar, executar, sair do projeto — e o perfil ativo decide o que é permitido. As operações sensíveis e todas as recusas são escritas num registo de auditoria apenas de acrescento.

Tão importante quanto isso é o que o Guardian **não** afirma: não é uma sandbox, não isola o sistema operativo e não governa o que o usuário ou outros programas fazem fora da aplicação — incluindo a ligação direta de dispositivo da própria Muse, que pertence à conta e ao emparelhamento do usuário. Um texto de segurança que promete demais é, ele próprio, uma vulnerabilidade; a documentação diz exatamente o que o mecanismo faz.

### Time Machine: um histórico que se pode verificar

Os checkpoints guardam o conteúdo dos arquivos endereçado pelo seu hash SHA-256, por isso o conteúdo idêntico é guardado uma só vez e qualquer corrupção é detetável. Um restauro nunca escreve às cegas: o manifesto é validado, os arquivos são encenados e verificados, um checkpoint de segurança é criado antes, e a operação fica registada em diário. Os arquivos de credenciais são excluídos dos checkpoints por política, e o manifesto regista o que foi saltado. O limite declarado, por escrito: o restauro é encenado e com diário, não globalmente atómico.

### Exportações que se varrem a si próprias

Antes de um projeto sair da máquina como ZIP, uma varredura procura segredos. Os achados são reportados como metadados mascarados — tipo, arquivo, linha, um prefixo de quatro caracteres — nunca o valor. Se algo for encontrado, a exportação para e espera por uma decisão explícita. Uma auditoria de privacidade ao repositório público, executada com o Gitleaks sobre todo o histórico, não encontrou nenhuma credencial real alguma vez publicada; o relatório da auditoria está no repositório.

## Ala criativa — Porque vive um Game Studio num workspace de código

Porque a mesma pessoa que escreve serviços de manhã prototipa um jogo à noite — e porque um agente que consegue ver os teus sprites pode ajudar no teu jogo, não só nas tuas folhas de cálculo. O Game Studio inclui um editor de pixel art com camadas, paletas e frames de animação, exportação de spritesheets e modelos de projeto para jogos. É também um lembrete permanente da tese do projeto: o workspace deve adaptar-se ao trabalho, e não o contrário.

![O Pixel Art Editor, a meio de um sprite](https://vinirchaves.github.io/muse-studio-v/assets/shots/pixel-art-editor.jpg)

![Quality Lab — os testes do próprio projeto, a um clique](https://vinirchaves.github.io/muse-studio-v/assets/shots/quality-lab.jpg)

## Validação — O que foi realmente verificado

- **570 testes automáticos, 0 falhas** (Linux, 44 arquivos), executados de novo no início deste lançamento.
- **Vinte fluxos de ponta a ponta exercitados de verdade** contra a build 6.1.0 instalada — projetos, editor, chat, criação de arquivos pelo agente, terminal, Time Machine, exportação, Game Studio — mais dois cenários negativos: uma tentativa de escape de caminho recusada, e uma exportação com um segredo plantado bloqueada.
- **Uma resposta real da Muse** produzida através da aplicação instalada e da ponte local, verificada no histórico da sessão.
- **Rollback ensaiado de verdade:** 6.1.0 → 6.0.0 → 6.1.0, com projetos e histórico de conversas intactos.
- **Todas as combinações de tema e cor de destaque** medidas quanto ao contraste de texto WCAG AA (pior caso 4,67:1).
- **Arranque medido** na máquina do autor: ~0,4 s a quente, contra uma base pré-FOUNDATION de 862 ms.

## Limitações — Escritas de propósito

- A integração Muse depende do Muse Gadget SDK, que não é uma plataforma de desenvolvimento; a Meta pode alterar ou suspender esse uso nos termos dela. A integração é experimental.
- O Guardian governa apenas as operações mediadas pela aplicação — não é uma sandbox do sistema operativo.
- Os restauros da Time Machine são encenados e com diário, não globalmente atómicos.
- A tradução da interface cobre a UI; alguns textos longos de ajuda e relatórios dinâmicos permanecem em PT-BR.
- O comportamento gráfico e de áudio foi validado pelo autor com a build instalada, não por testes de renderização automáticos; não foi executado nenhum teste prolongado de fugas de memória.
- A distribuição é hoje centrada no Windows; o ZIP portátil está documentado em vez de anexado à release, devido ao seu tamanho (~104 MB).

## Lições e próximos passos — O que esta experiência defende

Três lições sobreviveram ao contacto com a realidade. **A memória muda a relação** — um agente que consegue pesquisar o histórico real do projeto responde de forma diferente de um que começa a frio. **As permissões são uma funcionalidade que os usuários sentem** — um interruptor de perfil que governa visivelmente o agente transforma a confiança de promessa em interface. E **o histórico é o verdadeiro produto** — checkpoints, registos de auditoria e linhas do tempo são o que permite a um humano delegar com confiança, em vez de esperança.

A seguir: publicar os workflows de CI preparados, simplificar o primeiro emparelhamento, alargar a cobertura de idiomas e manter as demos honestas. O repositório está aberto; issues e discussão são bem-vindos lá.

### Créditos

Desenhado e dirigido por Vinícius Ribeiro Chaves (SilverBadger Research). Desenvolvido em colaboração com a IA da Muse. Construído com Electron, Monaco Editor e xterm.js. A ligação à Muse usa o Muse Gadget SDK oficial (código Apache-2.0; os termos do serviço continuam a ser da Meta). O Muse Studio V é independente e experimental — sem afiliação nem endosso da Meta.
