# FOUNDATION — Quality Lab (2026-12-01)

## 1. Classificação das suítes existentes

Método: leitura de cada ficheiro em `src/tests/` (o que executa de facto, não o nome). Totais da suíte encadeada (`npm test`): **528 testes, 0 falhas**.

| Série | Ficheiros | Tipo dominante | O que prova |
|---|---|---|---|
| base | run.js | Comportamental | Núcleo: ficheiros, BD, checkpoints v1→v2, contexto, modos |
| M (4.0) | m1–m7 | Comportamental | Módulos core executados contra dirs/BD temporários |
| N (4.1) | n1–n7, n9 | Comportamental | Idem (equipas, memória, skills, diagnóstico) |
| N | n8 | Contrato | Versão do pacote e amarração da geração (atualizado p/ 6.1.0 na fase de Instalação) |
| A (5.0) | a1–a4, a6–a8 | Comportamental/misto | Export, builds, tarefas longas, automação — executam os módulos |
| A | a5, a9 | Contrato | Estrutura/ligações da interface |
| V (6.0) | v2–v8, v10 | Contrato | Design system, temas, prosa pt-BR, privacidade (v10), ordem do DOM — contratos úteis, não comportamento |
| F1 | f1.js | Comportamental | Guardian: perfis, negação, auditoria — módulos reais |
| F2 | f2.js | Comportamental | Time Machine 2.0: dedup, integridade, restauro encenado, manifesto adulterado |
| F3 | f3.js | Comportamental (par simulado) | Bridge 3.0: watcher real como subprocesso contra um `musegadget` falso — prova o protocolo local, **não** a Muse real |
| F4 | f4.js | Comportamental | Deteção de segredos e Export Center sobre fixtures |
| F5 | f5.js | Comportamental | PTY real (Linux): eco avaliado, ANSI, resize via `stty size` |
| F6 | f6.js | Contrato/dados | Dicionários i18n completos e consistentes; IDs persistidos fora dos dicionários |
| F7 | f7.js | Medição | Contraste WCAG recalculado dos tokens reais (não é string-match: computa luminância) |
| F8 | f8.js | Contrato | Portabilidade de caminhos, instalador, versão |

Leitura honesta: a maioria dos testes históricos da interface (série V, parte da A) são **contratos** — detectam regressões de estrutura e de prosa, mas não exercitam comportamento. O comportamento real está nos módulos core (séries M/N/F) e, a partir desta fase, no E2E abaixo. Os testes simulados (f3) estão separados dos reais: a ponte com a Muse verdadeira só é provada pelo E2E (F8–F10).

## 2. E2E real — os 20 fluxos do briefing (§12)

Harness: build real 6.1.0 a correr com CDP (porta 9225), conduzida por `src/tests/ql/` (partes A/A2/A3 + B após relançamento), projeto descartável, verificação em disco/BD/histórico — nunca apenas "a UI mudou". Duas passagens iniciais falharam por defeitos do próprio harness (abrir o editor pelo modelo errado; interpolação do sid do PTY; Ctrl+S sintético ao nível do documento, que não alcança o handler real em `#editor`/Monaco) — corrigidos e repetidos; os resultados abaixo são os das passagens corrigidas.

| # | Fluxo | Resultado | Evidência |
|---|---|---|---|
| 1 | Abrir o aplicativo | REAL | appInfo: 6.1.0, Electron 45.5.0 |
| 2 | Criar um projeto | REAL | `projectAddPath` registou o projeto (id 99). Nota: o criador visual escolhe a pasta com um diálogo nativo — não automatizável sem sessão interativa; a pasta foi criada em disco pelo harness |
| 3 | Abrir um projeto existente | REAL | Clique real na lista da Home; `S.project=ql-proj`, sessão 97 |
| 4 | Criar e editar arquivos | REAL | `openFile` + edição no Monaco sobre o modelo do ficheiro (`/ql-nota.txt`) |
| 5 | Salvar alterações | REAL | Keydown Ctrl+S sobre `#editor` (handler real da app) → conteúdo confirmado em disco |
| 6 | Consultar diagnósticos | REAL | `editorDiagnose` devolveu 1 diagnóstico para código com erro de sintaxe |
| 7 | Utilizar a pesquisa | REAL | Pesquisa "linha dois": 1 resultado após a gravação |
| 8 | Enviar uma tarefa à Muse | REAL | Compositor real + `sendChat()` com nonce único |
| 9 | Receber o resultado | REAL | Histórico da sessão contém a resposta da Muse com o nonce exato |
| 10 | Verificar alterações reais | REAL | A sessão Muse criou `ql-agent.txt` no projeto com o conteúdo exato pedido (verificado em disco) |
| 11 | Criar um checkpoint | REAL | Checkpoint sobre o ficheiro salvo (id registado) |
| 12 | Restaurar arquivos | REAL | Após apagar o conteúdo, o restauro repôs "linha um/linha dois" — confirmado em disco |
| 13 | Utilizar o terminal | REAL | PTY real (ConPTY): `echo QL_TERM_42` presente no buffer do xterm |
| 14 | Importar uma skill | REAL | `skillsInstall` + presença em `skillsList` (skill temporária removida depois) |
| 15 | Utilizar o editor de pixel art | REAL | Pintura 32×32 programática no editor real + "Salvar no projeto" → PNG em disco |
| 16 | Exportar um projeto | REAL (preview) / diálogo (zip) | `exportPreview` real com 1 aviso de segredo detetado; o ZIP final exige o diálogo nativo de gravação (devolve null sem sessão interativa) — limitação declarada, não contornada |
| 17 | Fechar o projeto | REAL | Clique em Início → Home |
| 18 | Retornar à home | REAL | Vista de boas-vindas visível |
| 19 | Reabrir o aplicativo | REAL | Instância terminada por PID e relançada; CDP responde |
| 20 | Confirmar persistência | REAL | Após relançar: projeto listado, ficheiro restaurado intacto, checkpoints presentes, histórico com o nonce, tema do utilizador intacto (oled) |

### Cenários negativos (também no harness)
- **N1 — escrita fora da raiz:** `studio:write` com `../fora-da-raiz.txt` → recusado ("Caminho fora da pasta do projeto").
- **N2 — exportar com segredo sem confirmação:** com um ficheiro de segredo plantado, `exportZip` sem ack → bloqueado pela camada de privacidade antes de qualquer diálogo.

### Limpeza
O projeto de teste foi removido do registo (`projectRemove`), a pasta e a skill temporária foram apagadas, e nenhum dado do utilizador foi alterado (o tema e as definições foram lidos, nunca escritos, pelo harness).

## 3. Separação simulado vs real
- **Simulado:** f3 (watcher contra musegadget falso), fixtures de f4, PTY Linux de f5 (o PTY Windows foi provado ao vivo na fase do Terminal e outra vez aqui, F13).
- **Real:** todos os fluxos E2E acima, incluindo a Muse verdadeira via ponte oficial (F8–F10).
