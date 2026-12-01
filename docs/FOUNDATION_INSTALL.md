# FOUNDATION — Instalação profissional (2026-12-01)

## Caminhos portáveis
- Varredura de literais de máquina (`vinic`, `327RRN3`, caminhos absolutos de utilizador) sobre 41 ficheiros de código da app + watcher da ponte + instalador: **zero ocorrências** (guarda permanente em `src/tests/f8.js`).
- A app deriva todos os caminhos de APIs do sistema: dados em `%APPDATA%\muse-studio` (Electron `app.getPath`), ponte a partir de `app.getPath('home')`, instalador via `Environment.GetFolderPath`.

## Instalador reproduzível
- Fonte única `installer/InstalarNexus.cs`; comando de compilação documentado em `installer/README.md` (csc.exe do .NET Framework, sem dependências).
- Recompilado nesta fase: **10 752 bytes** — o mesmo tamanho do instalador publicado na release v6.0.0.
- Teste de fumo do binário recompilado: `/auto` sem a pasta `App` ao lado → **código de saída 2**, como documentado (0 = sucesso, 3 = erro/bloqueio).
- `DisplayVersion` do registo de desinstalação acompanha `src/package.json` (guarda em f8).

## Versão
- Release FOUNDATION = **6.1.0**. Fonte única: `src/package.json` (`core/brand.js` lê dele). O teste `n8.js` foi atualizado de 6.0.0 para 6.1.0 — alteração de contrato intencional e documentada aqui (a asserção continua a fixar a versão exata da geração corrente).

## Assistente de primeira execução
- Cartão **"Primeiros passos"** no topo da Home (`#firstrun-card`), visível até o utilizador concluir (`settings firstrun_done=1` — nunca marcado por testes nem pela auditoria).
- Três passos reais: (1) estado da ponte ao vivo + botão que abre o Diagnóstico; (2) criar projeto novo ou abrir pasta (reutiliza as ações reais da Home); (3) onde ficam os dados. Botão "Concluir" persiste a dispensa.

## Arranque sem Muse (prova ao vivo)
- Com o serviço da ponte parado de propósito: a build de teste 6.1.0 arrancou (416 ms), mostrou "● inativa — usa o diagnóstico", o cartão de primeiros passos com o texto de orientação correto, e a lista de projetos real (projeto-demo). Editor, terminal, arquivos e configurações são locais e não dependem da ponte.
- A ponte foi religada a seguir e confirmada (serviço ativo, heartbeat v3).

Suíte após esta fase: **528 PASS, 0 FAIL**.
