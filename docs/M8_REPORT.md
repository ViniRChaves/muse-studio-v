# NEXUS 4.0 — M8: Empacotamento, aceitacao e entrega (2026-11-30)

## Build reproduzivel
- Um comando: node tools/build-dist.js — monta runtime Electron (da instalacao v3 auditada no M0) + app NEXUS + node_modules Windows (better-sqlite3 ABI Electron) + Monaco vendored, com build-manifest.json (lista de ficheiros + SHA-256 do exe). Sem passos manuais (a v3 foi montada por copias app/app2/app3).
- Icone: nexus.ico (PNG-in-ICO) gerado de assets proprios; icone da janela = renderer/icon.png novo.
- Dados: package name "muse-studio" mantido -> a v4 usa a mesma pasta de dados da v3 (%APPDATA%\muse-studio); projetos e sessoes preservados (provado via CDP: projeto-demo e Projetinho carregados).

## Artefactos
- Instalador: "Instalar Muse Studio Nexus.exe" (WinForms proprio, fonte em installer/InstalarNexus.cs; instala em %LOCALAPPDATA%\Programs\Muse Studio Nexus, atalhos com icone, registo de desinstalacao, modo /auto). TESTADO: instalacao silenciosa com exit 0, atalhos criados, app instalada arranca com o titulo correto.
- Pasta da app (kit): Desktop\Desktop\MUSE-STUDIO-NEXUS (App + instalador).
- Portatil: dist/Muse-Studio-Nexus-4.0-portable.zip (119 MB) no WSL.
- Sem assinatura digital (declarado no LEIA-ME e no manual): SmartScreen pode avisar.

## Validacao
- Suite completa final: 131/131 PASS (26 v3 + M1 12 + M2 16 + M3 17 + M4 14 + M5 20 + M6 14 + M7 12).
- Cenario C AO VIVO: duas sessoes Muse reais em paralelo (ALFA/BETA em 8s).
- CDP na app empacotada/instalada: titulo, marca, IPC e projetos reais verificados; captura real em docs/screenshots/packaged-boot.png.
- Cenarios A–I: ver docs/ACCEPTANCE.md (4 provados ao vivo/nucleo completo, restantes com nucleo provado e passo humano identificado — sem simulacoes).

## Espaco em disco (aviso)
- C: ficou com ~976 MB livres apos instalar (a copia de staging no Desktop + a instalada ocupam ~570 MB). A app instalada funciona sem a pasta de staging; o kit pode ser regenerado pelo build. Recomenda-se libertar espaco no C: em breve.

## Limitacoes finais (herdadas e declaradas)
- Sem PTY no terminal; sem diff por pixel nas capturas; cancelar nao interrompe ferramentas remotas; SDK sem tokens/modelo/streaming (a UI nao os mostra); scripts de skills do utilizador sem sandbox; nao executar v3 e v4 em simultaneo (mesma base de dados).

## Roadmap sugerido
- node-pty para terminal completo (exige rebuild nativo e espaco em C:); diff visual por pixel com descodificador PNG; worktrees Git por agente; assinatura digital; atualizacoes automaticas locais.
