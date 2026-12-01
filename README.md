<div align="center">

<img src="branding/final/png/app-icon-256.png" alt="Muse Studio V" width="128">

# Muse Studio V

### *Develop without limits.*

Um ambiente de desenvolvimento desktop completo — editor, arquivos, Git, terminal e ferramentas — com a **Muse como agente**, ligado à sua própria conta através da ponte oficial (Muse Gadget SDK). Sem APIs pagas, sem modelos de terceiros, sem enviar o seu código para servidores desconhecidos: a inferência corre na sua Muse, no seu PC.

![versão](https://img.shields.io/badge/vers%C3%A3o-6.0.0-6899ED) ![Electron](https://img.shields.io/badge/Electron-33.2.1-47848F) ![testes](https://img.shields.io/badge/testes-403%2F403-1D9E57) ![licença](https://img.shields.io/badge/licen%C3%A7a-MIT-F0F0F2)

</div>

![Muse Studio V — workbench](docsV/shots-v2/v2-projeto.png)

> Captura real da aplicação (tema claro). Mais capturas e comparações antes/depois em [`docsV/quality-lab/`](docsV/quality-lab/index.html).

---

## O que é

O **Muse Studio V** é uma IDE desktop para Windows construída sobre Electron 33 e o editor Monaco (o mesmo núcleo do VS Code). A diferença: o painel de agente fala com a **sua Muse** através de uma ponte local por arquivos, usando o **Muse Gadget SDK oficial** — o mesmo mecanismo que permite à Muse operar dispositivos pareados. Você abre um projeto, descreve a tarefa, e a Muse trabalha com as ferramentas dela na sua conta, enquanto a app trata de arquivos, checkpoints de segurança, Git, exportações e organização.

O projeto nasceu como ferramenta pessoal e foi reconstruído ao longo de várias gerações (3.0 → 4.0 NEXUS → 5.0 ASCENSION → **V**). Esta versão é um redesign completo de identidade, design system e experiência — sem reescrever o núcleo que já funcionava.

## Funcionalidades

**Workbench**
- Barra de atividades, 9 menus profissionais (Arquivo, Editar, Exibir, Projeto, Agentes, Terminal, Ferramentas, Exportar, Ajuda), Command Center (Ctrl+K) e barra de status com dados reais (ponte, projeto, Git, tarefas, problemas, cursor).
- Layouts: Agente, IDE, Preview, Game Studio e Foco; painéis redimensionáveis com estado guardado por projeto; chat à direita ou à esquerda; **F11 = tela cheia nativa**.

**Editor (Monaco 0.45)**
- Abas com fixar/sujo/dividir, breadcrumbs clicáveis, estrutura do documento, pré-visualização Markdown e de página.
- Separador **Problemas** com diagnósticos reais do Monaco (clique salta para a linha).
- Decorações Git na árvore (novo/modificado/apagado a partir do `git status` real) e ramo + nº de alterações na barra de status.
- Ações de agente sobre a seleção (explicar, corrigir, refatorar, testes, documentar, segurança) e **atalhos estilo VS Code** (ver tabela abaixo).

**Agente Muse (a ponte)**
- Sessões por projeto, 9 modos de trabalho (Chat, Code, Plan, Build, Deep Build, Game, Creative, Research, Audit, Depuração), comandos `/`, referências `@arquivo`, anexos de imagem, histórico persistente em SQLite.
- **Guardian**: toda a escrita em disco passa por validação de raízes registadas e checkpoints automáticos (Time Machine) — dá para reverter.
- A app **nunca inventa** streaming, tokens ou métricas: o SDK não os expõe, e a interface mostra apenas o que é real.

**Centrais de ferramentas**
Agent Teams (papéis editáveis), Memória & Context Engine (FTS5), Skills e Extensões com Skill Factory, Automações locais, Export Center e Build & Release (ZIP sem segredos, com manifesto), Quality Lab, Visual Intelligence, Performance Lab, Benchmark de modelos de trabalho, Centro de Diagnóstico, Time Machine e Centro de Tarefas com tarefas longas em etapas (~600 s por envio, encadeadas).

**Design System "Studio V"**
- Tokens semânticos e **5 temas** aplicados a tudo, incluindo o Monaco: Studio Dark, Studio Light, Studio Midnight, Studio OLED e Studio Custom (cor própria).
- Tipografia Segoe UI/Inter + Cascadia Code/Consolas, escala de 4 px, contraste WCAG medido entre 10,3 e 21,0, foco visível, movimento reduzido respeitado, interface integral em **português do Brasil**.

## Como funciona a ponte

```mermaid
flowchart LR
    A[Muse Studio V<br/>Electron] -->|tarefas .json| B[(Pasta da ponte<br/>inbox / outbox / status)]
    C[Watcher Node.js] -->|lê e executa| B
    C -->|musegadget send-user-msg| D[Muse Gadget SDK<br/>dispositivo pareado]
    D --> E[Sua conta Muse<br/>sessão por projeto]
    E -->|resposta| D --> C --> B -->|resposta .json| A
```

- A app escreve tarefas numa pasta local; um pequeno watcher em Node entrega cada tarefa à sua Muse com o CLI oficial `musegadget`, numa sessão própria por projeto, e devolve a resposta.
- **É tudo local**: nenhum servidor, nenhuma porta aberta, nenhuma chave de API no código. A autenticação é a da sua conta Muse e do seu dispositivo pareado.
- Este repositório **não contém credenciais, tokens nem ligações de ninguém** — cada utilizador liga a **sua própria** Muse (passos abaixo).

## Usar com a sua própria Muse

Pré-requisitos: conta **Muse**, a app Muse, o **Muse Gadget SDK** instalado no seu PC com o **PC pareado como gadget** na sua conta (no Windows, WSL2), e **Node.js**.

1. **Crie a pasta da ponte** — a app usa `<a-sua-home>/Desktop/Desktop/MUSE-STUDIO/bridge` (a pasta `MUSE-STUDIO` ao lado, na mesma raiz, guarda os anexos). Não precisa de criar as subpastas: o watcher cria `inbox`, `outbox`, `status`, `cancel`, `sessions`.
2. **Copie o watcher** [`bridge/bridge-watcher.js`](bridge/bridge-watcher.js) para dentro da pasta `bridge`.
3. **Arranque o watcher** no ambiente onde o Gadget SDK vive (WSL/Linux):
   ```sh
   cd ~/Desktop/Desktop/MUSE-STUDIO/bridge   # ajuste ao seu caminho
   sh /caminho/para/bridge/boot-watcher.sh
   ```
   Se o `musegadget` não estiver no caminho por omissão do watcher, defina `MUSEGADGET_BIN=/caminho/para/musegadget`.
4. **Abra o Muse Studio V** e um projeto. A barra de status mostra o estado da ponte a partir de `heartbeat.json`.
5. **Envie uma tarefa** no painel Muse. O watcher cria automaticamente uma sessão da sua Muse por projeto (`sessions/*.json`, UUID aleatório) e a resposta aparece no chat quando a tarefa termina.

Problemas? Verifique `bridge/watcher.log`, o `heartbeat.json` (atualizado a cada segundo) e se o seu gadget está online na app Muse.

## Instalação (Windows)

Na página de **Releases** deste repositório:

- **`Instalar-Muse-Studio-V.exe`** — o instalador. Ele copia a pasta `App` que estiver ao seu lado para `%LOCALAPPDATA%\Programs\Muse Studio Nexus`, cria os atalhos "Muse Studio V" e regista a desinstalação. Coloque-o ao lado da pasta `App` (vem no pacote portátil/kit) e execute.
- Os seus dados vivem em `%APPDATA%\muse-studio` — **atualizações nunca os apagam**.
- O executável não é assinado digitalmente: o SmartScreen pode pedir confirmação na primeira execução.

## Correr a partir do código-fonte

```sh
git clone https://github.com/ViniRChaves/muse-studio-v.git
cd muse-studio-v/src
npm install            # better-sqlite3 (módulo nativo)
# Monaco 0.45 (MIT): obter o pacote oficial e copiar a pasta vs
npm pack monaco-editor@0.45.0 && tar -xzf monaco-editor-0.45.0.tgz \
  && mkdir -p renderer/vendor/monaco && cp -r package/vs renderer/vendor/monaco/vs
npx electron@33 .      # ou use um runtime Electron 33 existente
```

Notas honestas de build:

- `better-sqlite3` precisa de ser compilado/reconstruído para a ABI do Electron (`npx @electron/rebuild`) se o `npm install` trouxer o binário do Node.
- O build da distribuição (`node tools/build-dist.js`) monta a pasta da app a partir de um runtime Electron 33 local: defina `NEXUS_ELECTRON_RUNTIME=/pasta/do/runtime` (pasta com o executável Electron e os `.pak`). Sem a variável, usa os caminhos internos do autor.
- O watcher da ponte corre em separado (ver acima) — a app funciona sem ele para tudo o que não é o agente.

## Atalhos principais

| Atalho | Ação |
|---|---|
| Ctrl+K | Paleta de comandos |
| Ctrl+P | Ir para arquivo |
| Ctrl+S | Salvar |
| Ctrl+` | Terminal |
| F11 | Tela cheia (nativa) |
| Ctrl+/ | Comentar (editor) |
| Ctrl+D | Próxima ocorrência (editor) |
| Alt+↑/↓ | Mover linha (editor) |
| Ctrl+Shift+D | Duplicar linha (editor) |
| Ctrl+Shift+U / Ctrl+U | Maiúsculas / minúsculas (editor) |
| Alt+J | Juntar linhas (editor) |
| F1 | Comandos do editor (Monaco) |

A lista completa está em **Ajuda → Atalhos de teclado** dentro da app; os atalhos da aplicação são remapeáveis em Configurações → Atalhos.

## Testes

```sh
cd src && npm test
```

**403 testes** em suites por marco (núcleo, Guardian, ponte, workbench, temas, acessibilidade, contratos de pt-BR e de privacidade do código), todos verdes. A regra do projeto: nenhum marco fecha sem a suite completa a passar e sem verificação ao vivo na aplicação instalada.

## Estrutura do repositório

| Pasta | Conteúdo |
|---|---|
| `src/` | A aplicação (main, preload, renderer, core, testes, ferramentas) |
| `bridge/` | O watcher da ponte + script de arranque (copiar para a pasta da ponte) |
| `branding/` | Kit de marca completo: símbolo V, lockups, ícones SVG/PNG/ICO, manual de marca |
| `installer/` | Código-fonte do instalador (C# WinForms, sem dependências) |
| `docs/`, `docs41/`, `docs50/` | Relatórios das gerações 4.0, 4.1 e 5.0 |
| `docsV/` | A missão V: auditoria, design system, relatórios por marco, Quality Lab, changelog e manual |

## Documentação

- [Manual do usuário](docsV/MANUAL-V.md) · [Changelog V](docsV/CHANGELOG-V.md)
- [Design System "Studio V"](docsV/DESIGN_SYSTEM.md) · [Manual de marca](branding/BRAND.md)
- [Visual Quality Lab](docsV/quality-lab/index.html) — antes/depois e auditorias medidas
- Relatórios por marco em `docsV/` (V0–V9), incluindo a **revisão de design independente** e as suas correções (V8).

## Limitações conhecidas

- Sem streaming de respostas nem métricas de tokens/modelo — o Gadget SDK não os expõe; cada envio à ponte está limitado a ~600 s (tarefas longas avançam por etapas encadeadas).
- Terminal integrado sem PTY completo (linha a linha, CMD/PowerShell/Bash).
- Executável não assinado; o ícone do ficheiro `.exe` no Explorer é o de base do Electron (atalhos, janela e barra de tarefas usam o símbolo V).
- Capturas de ecrã finais e alguns fluxos com diálogos nativos do Windows (exportar ZIP, escolher pasta) exigem a sessão desbloqueada — a verificação automatizada foi feita por DOM/estilos computados e está registada como tal nos relatórios.

## Créditos

Criado e mantido por **Vinícius Ribeiro Chaves** — [github.com/ViniRChaves](https://github.com/ViniRChaves) · SilverBadger Research.

Construído em colaboração com a **Muse** (Meta AI), que é também o agente a que a aplicação se liga. O símbolo V e o design system são obra original deste projeto. Monaco é © Microsoft (MIT); Electron é © OpenJS Foundation (MIT).

## Licença

[MIT](LICENSE) © 2026 Vinícius Ribeiro Chaves — use, modifique e distribua, mantendo o aviso de copyright. Componentes de terceiros mantêm as suas licenças (Monaco/Electron: MIT).

---

### English summary

**Muse Studio V** is a Windows desktop IDE (Electron 33 + Monaco) whose agent panel talks to **your own Muse account** through a local file-based bridge powered by the official Muse Gadget SDK — no paid APIs, no third-party models, no credentials in the repo. Features: full workbench with 9 menus and a real status bar, 5 themes over a semantic design-token system, Git decorations, a real Problems panel, project sessions with 9 work modes, a Guardian with automatic checkpoints, tool centers (teams, memory, skills, automations, export, diagnostics, time machine), 403 passing tests, and a complete brand/design-system documentation set. Connect your own Muse by pairing your PC as a gadget and running the watcher in `bridge/` (see "Usar com a sua própria Muse" above). MIT © Vinícius Ribeiro Chaves.
