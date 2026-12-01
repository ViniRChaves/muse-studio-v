# 5.0 — A10: Aceitacao sobre a versao instalada e entrega (2026-12-01)

## Instalacao real
- Kit novo Desktop\Desktop\MUSE-STUDIO-NEXUS-50 (App + instalador + manual + changelog + ZIP portatil de 109 MB).
- Instalador corrido com /auto: exit 0; a versao instalada em %LOCALAPPDATA%\Programs\Muse Studio Nexus passou a ser a 5.0.0 (package.json verificado), sobre a mesma pasta de dados de sempre — projetos, sessoes e definicoes preservados. Rollback: kit 4.1 intacto em MUSE-STUDIO-NEXUS-41 e backup pre-5.0 em ~/backups/muse-studio-5.0-pre-20261201.

## Cenarios de aceitacao (sobre a versao INSTALADA, via CDP)
- A Arranque a frio: 1568 ms do lancamento do processo ate a interface responder (medicao externa por PowerShell; o arranque interno medido no A0 era 714 ms). PASS
- B Menus: 8 menus presentes (incl. Exportar e Ajuda) e cabecalho sem transbordo a 1484px. PASS
- C Criar projeto pelo modelo site-html (com Git): ficheiros reais criados; projeto "Aceitacao 50" ficou na lista dele como evidencia. PASS
- D Chat real: nonce ACEITACAO50-39316 respondido pela conta Muse na primeira sondagem. PASS
- E Tarefa longa de 2 etapas: concluida 2/2; MARCO.txt com as duas linhas exatas. PASS
- F Build static-zip: codigo 0, artefacto ZIP real verificado no disco. Nota honesta: o Export ZIP da interface abre a caixa de dialogo Guardar do Windows (fluxo humano, nao automatizavel em headless); o motor de exportacao esta provado por testes de nucleo (A3) e pelo historico de exportacoes. PASS (build) / fluxo de dialogo manual.
- G Time Machine/Guardian: checkpoint -> alteracao -> restauro repoe o conteudo. (A primeira tentativa falhou por erro do MEU teste: a lista de checkpoints e do mais recente para o mais antigo e eu restaurei o mais antigo — que ate apagou o MARCO.txt, como manda a semantica de restauro. Corrigido o teste, PASS com o checkpoint certo.) PASS
- H Extensoes: Skill Factory cria e valida -> exporta .skill.zip -> remove -> instala do ZIP com o mesmo id. PASS
- I Notificacoes: eventos reais registados (tarefas longas/builds) visiveis na lista. PASS
- J Diagnostics Center: ponte ativa, versao 5.0.0, relatorio exportado e verificado no disco. PASS

## Entrega
- Suite final: 314 PASS, 0 FAIL, exit 0 (224 da 4.1 + 90 da 5.0).
- Kit: instalador, ZIP portatil (109 MB), MANUAL-5.0.md, CHANGELOG-5.0.md, relatorios A0-A10 em docs50/.
- Limitacoes declaradas (repetidas do manual): sem streaming nem telemetria de modelo/tokens (o SDK nao expoe), espera maxima de ~600 s por envio (tarefas longas avancam por etapas), executavel nao assinado, automacoes com a app aberta, primeira abertura grafica continua a ser do utilizador.
