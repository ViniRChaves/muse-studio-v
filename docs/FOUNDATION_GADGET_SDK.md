# FOUNDATION — Conformidade com o Muse Gadget SDK

Verificação feita em 2026-12-01. Fontes primárias: os termos oficiais do Gadget SDK Token em `gadgets.muse.ai/sdk-terms` (texto lido nessa data) e o repositório `facebookincubator/muse-gadget-sdk` (código sob Apache License 2.0). Este documento não é aconselhamento jurídico; regista o que os termos dizem e como este projeto se posiciona face a eles.

## O que dizem os termos (resumo fiel)

- **§1 — Uso permitido.** Os Gadget SDK Tokens destinam-se a uso pessoal, não comercial, com a **própria conta Muse** do utilizador, e a dispositivos construídos e partilhados nos termos do §2.
- **§2 — Tokens e dispositivos partilhados.** O token é pessoal: não deve ser partilhado nem publicado, exceto incorporado em **no máximo 50 dispositivos** disponibilizados a outros (um token pode estar ligado a no máximo 50 dispositivos no total). É proibido incorporar o token em qualquer dispositivo que seja **vendido**, **anunciado**, **oferecido ou listado publicamente** (incluindo marketplaces e lojas de aplicações) ou fornecido em ligação com **promoção, incentivo ou recompensa**. Qualquer outra distribuição exige **autorização prévia por escrito da Meta**. Quem disponibiliza um dispositivo deve informar os destinatários sobre o que ele faz com os dados deles antes do pareamento, e não pode sugerir que a Meta fez ou endossa o dispositivo. Se um token for revogado, deve ser removido dos dispositivos disponibilizados.
- **§3 — Dados de terceiros.** É proibido usar um token para aceder a qualquer conta Muse que não a própria, ou para recolher, guardar, transmitir ou processar dados Muse de outra pessoa.
- **§4 — Segurança e lei.** Quem constrói é responsável pela segurança do que constrói e pelo cumprimento da lei aplicável.
- **§5 — Não é um produto suportado.** O Gadget SDK e os tokens são fornecidos "tal como estão": **não são um produto suportado nem uma plataforma de desenvolvimento**, e podem mudar, deixar de funcionar ou ser retirados a qualquer momento, com ou sem aviso.
- **§6 — Suspensão.** A Meta pode suspender ou retirar o acesso a qualquer momento, incluindo quando considere que os termos foram violados ou que o acesso cria risco para utilizadores da Muse, contorna ou remove restrições de uso ou outras medidas de segurança, ou **ativa funcionalidade desativada pela Meta**.
- **§7 — O código do SDK.** O código-fonte do Gadget SDK é licenciado separadamente sob **Apache License 2.0**; estes termos não limitam os direitos dessa licença, mas **a licença do código não concede qualquer direito sobre os Gadget SDK Tokens**.

## Postura deste projeto (verificado em 2026-12-01)

1. **Só código próprio é distribuído.** Este repositório contém apenas o código do Muse Studio V, licenciado sob MIT. A licença MIT cobre este código; não concede direitos sobre o serviço Muse nem sobre tokens do Gadget SDK (declarado nos dois READMEs).
2. **Nenhum token é incorporado, distribuído ou pedido.** A aplicação não contém, não pede e não transmite qualquer Gadget SDK Token. O pareamento é feito pelo utilizador, com a conta dele, através do cliente oficial do SDK instalado por ele.
3. **Nenhum binário do SDK é incluído na distribuição.** Verificado nos manifestos de build gerados por `src/tools/build-dist.js`: build em `dist/` = 284 ficheiros, build de teste FOUNDATION = 308 ficheiros; em ambos, **zero** ficheiros com `gadget`/`musegadget` no nome. A ponte (`bridge/bridge-watcher.js`) invoca o CLI `musegadget` **já instalado na máquina do utilizador** pelo SDK oficial; não o redistribui.
4. **Cada utilizador usa a sua própria conta.** Os pré-requisitos no README exigem: conta Muse própria, o Muse Gadget SDK instalado no próprio PC e o PC pareado como gadget na própria conta. Nada no projeto acede a contas de terceiros (§3 não é acionado).
5. **Sem endosso implícito.** Auditoria de redação feita nesta fase: a expressão "ponte oficial" / "official bridge" foi corrigida nos dois READMEs — a ponte é código deste projeto; **oficial é o SDK**. Foi adicionada aos dois READMEs uma declaração explícita: o Muse Studio V é um projeto independente, não é feito, endossado nem patrocinado pela Meta.
6. **Uso pessoal da própria conta.** O cenário de uso documentado — o utilizador, no seu PC, com a sua conta, para trabalho dele — é o caso descrito no §1 dos termos.

## Riscos residuais (declarados, não escondidos)

- Os termos foram escritos a pensar em gadgets. Usar o canal de gadget como ponte de agente para uma IDE é uso pessoal da própria conta, mas a Meta pode interpretar o âmbito de outra forma, alterar os termos ou retirar o SDK a qualquer momento (§5/§6). Esse risco não é zero e não é apresentado como zero.
- Se o SDK ou os tokens forem retirados, o Muse Studio V continua a funcionar como IDE local completa (editor, ficheiros, Git, terminal, checkpoints, exportações); apenas o painel de agente perde a ligação à Muse.
- A distribuição deste código-fonte não aciona os limites do §2: não há token incorporado, não há dispositivo vendido/anunciado/listado e não há distribuição de credenciais. Uma eventual oferta comercial futura do produto **com** ligação à Muse exigiria reavaliação prévia destes termos.
