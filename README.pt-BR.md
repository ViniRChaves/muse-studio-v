<div align="center">

<img src="branding/final/png/app-icon-256.png" alt="Muse Studio V" width="128">

# Muse Studio V

### *Develop without limits.*

Um ambiente de desenvolvimento desktop completo — editor, arquivos, Git, terminal e ferramentas — com a **Muse como agente**, ligado à sua própria conta através de uma ponte local construída sobre o Muse Gadget SDK oficial. Sem APIs pagas, sem modelos de terceiros, sem enviar o seu código para servidores desconhecidos: a inferência corre na sua Muse, no seu PC.

![versão](https://img.shields.io/badge/vers%C3%A3o-6.1.0-6899ED) ![Electron](https://img.shields.io/badge/Electron-45.5.0-47848F) ![testes](https://img.shields.io/badge/testes-570%2F570-1D9E57) ![licença](https://img.shields.io/badge/licen%C3%A7a-MIT-F0F0F2)

</div>

![Muse Studio V — workbench](docsV/shots-v2/v2-projeto.png)

> Captura real da aplicação (tema claro). Mais capturas e comparações antes/depois em [`docsV/quality-lab/`](docsV/quality-lab/index.html).

---

## O que é

O **Muse Studio V** é uma IDE desktop para Windows construída sobre Electron 45 e o editor Monaco (o mesmo núcleo do VS Code). A diferença: o painel de agente fala com a **sua Muse** através de uma ponte local por arquivos, usando o **Muse Gadget SDK oficial** — o mesmo mecanismo que permite à Muse operar dispositivos pareados. Você abre um projeto, descreve a tarefa, e a Muse trabalha com as ferramentas dela na sua conta, enquanto a app trata de arquivos, checkpoints de segurança, Git, exportações e organização.

O projeto nasceu como ferramenta pessoal e foi reconstruído ao longo de várias gerações (3.0 → 4.0 NEXUS → 5.0 ASCENSION → **V**). A atualização **FOUNDATION (6.1.0)** consolidou a base: Electron atualizado para uma linha com suporte de segurança, Guardian 2.0, Time Machine 2.0, Bridge 3.0, terminal PTY real, deteção de segredos nas exportações e testes end-to-end reais dos fluxos principais.

## Funcionalidades

**Workbench**
- Barra de atividades, 9 menus profissionais (Arquivo, Editar, Exibir, Projeto, Agentes, Terminal, Ferramentas, Exportar, Ajuda), Command Center (Ctrl+K) e barra de status com dados reais (ponte, projeto, Git, tarefas, problemas, cursor).
- Layouts: Agente, IDE, Preview, Game Studio e Foco; painéis redimensionáveis com estado guardado por projeto; chat à direita ou à esquerda; **F11 = tela cheia nativa**.
- **Idioma da interface**: Português (BR), English ou Español (Configurações → Geral), sem alterar os identificadores guardados nos seus dados.
- Cartão de **primeiros passos** na primeira execução: estado da ponte, primeiro projeto e onde ficam os dados.

**Editor (Monaco 0.45)**
- Abas com fixar/sujo/dividir, breadcrumbs clicáveis, estrutura do documento, pré-visualização Markdown e de página.
- Separador **Problemas** com diagnósticos reais do Monaco (clique salta para a linha).
- Decorações Git na árvore (novo/modificado/apagado a partir do `git status` real) e ramo + nº de alterações na barra de status.
- Ações de agente sobre a seleção (explicar, corrigir, refatorar, testes, documentar, segurança) e **atalhos estilo VS Code** (ver tabela abaixo).

**Agente Muse (a ponte)**
- Sessões por projeto, 9 modos de trabalho, comandos `/`, referências `@arquivo`, anexos de imagem, histórico persistente em SQLite.
- **Bridge 3.0**: fila com escrita atómica, deduplicação persistente por identidade completa da tarefa, watchdog com timeout honesto, cancelamento que distingue "antes do envio" de "após o envio", recuperação de falhas sem reenviar tarefas.
- **Guardian 2.0**: perfis de permissão (Somente leitura, Workspace, Desenvolvedor, Administrativo, Personalizado) aplicados a todas as operações mediadas pela IDE, com registo de auditoria local das operações sensíveis e das negações. O âmbito exato — e o que o Guardian **não** controla (as ações diretas da Muse via Gadget SDK) — está documentado em [`docs/FOUNDATION_GUARDIAN.md`](docs/FOUNDATION_GUARDIAN.md).
- **Time Machine 2.0**: checkpoints com deduplicação por hash SHA-256, verificação de integridade, restauro encenado com checkpoint de segurança obrigatório, restauro seletivo por arquivo e retenção configurável.
- A app **nunca inventa** streaming, tokens ou métricas: o SDK não os expõe, e a interface mostra apenas o que é real.

**Terminal**
- Terminal de linha (CMD/PowerShell/Bash) e **terminal PTY real** (ConPTY no Windows, xterm.js): sessões interativas, cores ANSI, redimensionamento, Ctrl+C.

**Centrais de ferramentas**
Agent Teams (papéis editáveis), Memória & Context Engine (FTS5), Skills e Extensões com Skill Factory, Automações locais, Export Center (com **deteção de possíveis segredos** e confirmação antes de exportar), Build & Release, Quality Lab, Visual Intelligence, Performance Lab, Centro de Diagnóstico, Time Machine e Centro de Tarefas com tarefas longas em etapas (~600 s por envio, encadeadas).

**Design System "Studio V"**
- Tokens semânticos e **5 temas** aplicados a tudo, incluindo o Monaco: Studio Dark, Studio Light, Studio Midnight, Studio OLED e Studio Custom (cor própria).
- Contraste WCAG verificado por medição automática (texto ≥ 7:1; acento como texto ≥ 4,5:1 em todos os temas e cores), foco visível, movimento reduzido respeitado.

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

1. **Crie a pasta da ponte** — a app usa `<a-sua-home>/Desktop/Desktop/MUSE-STUDIO/bridge`. Não precisa de criar as subpastas: o watcher cria `inbox`, `outbox`, `status`, `cancel`, `sessions`.
2. **Copie o watcher** [`bridge/bridge-watcher.js`](bridge/bridge-watcher.js) para dentro da pasta `bridge`.
3. **Arranque o watcher** no ambiente onde o Gadget SDK vive (WSL/Linux):
   ```sh
   cd ~/Desktop/Desktop/MUSE-STUDIO/bridge   # ajuste ao seu caminho
   sh /caminho/para/bridge/boot-watcher.sh
   ```
   Se o `musegadget` não estiver no caminho por omissão do watcher, defina `MUSEGADGET_BIN=/caminho/para/musegadget`.
4. **Abra o Muse Studio V** e um projeto. A barra de status mostra o estado da ponte a partir de `heartbeat.json`.
5. **Envie uma tarefa** no painel Muse. O watcher cria automaticamente uma sessão da sua Muse por projeto (`sessions/*.json`, UUID aleatório) e a resposta aparece no chat quando a tarefa termina.

Problemas? Verifique `bridge/watcher.log`, o `heartbeat.json` e se o seu gadget está online na app Muse. A aplicação arranca e funciona **sem a ponte** para tudo o que é local (editor, arquivos, terminal, Git, checkpoints).

## Instalação (Windows)

Na página de **Releases** deste repositório:

- **`Instalar-Muse-Studio-V.exe`** — o instalador (código-fonte em [`installer/`](installer/README.md), compilação reproduzível documentada). Ele copia a pasta `App` que estiver ao seu lado para `%LOCALAPPDATA%\Programs\Muse Studio Nexus`, cria os atalhos "Muse Studio V" e regista a desinstalação. Coloque-o ao lado da pasta `App` e execute.
- Os seus dados vivem em `%APPDATA%\muse-studio` — **atualizações nunca os apagam**.
- O executável não é assinado digitalmente: o SmartScreen pode pedir confirmação na primeira execução.

## Correr a partir do código-fonte

```sh
git clone https://github.com/ViniRChaves/muse-studio-v.git
cd muse-studio-v/src
npm install            # better-sqlite3 13 (N-API: o mesmo binário serve Node e Electron 45)
# Monaco 0.45 (MIT): obter o pacote oficial e copiar a pasta vs
npm pack monaco-editor@0.45.0 && tar -xzf monaco-editor-0.45.0.tgz \
  && mkdir -p renderer/vendor/monaco && cp -r package/vs renderer/vendor/monaco/vs
# xterm 5.5 + addon fit (MIT): obter os pacotes oficiais e copiar os builds de browser
npm pack xterm@5.5.0 && tar -xzf xterm-5.5.0.tgz \
  && mkdir -p renderer/vendor/xterm && cp package/lib/xterm.js package/css/xterm.css renderer/vendor/xterm/
npm pack @xterm/addon-fit@0.10.0 && tar -xzf xterm-addon-fit-0.10.0.tgz \
  && cp package/lib/addon-fit.js renderer/vendor/xterm/
npx electron@45 .      # ou use um runtime Electron 45 existente
```

Notas honestas de build:

- O build da distribuição (`node tools/build-dist.js`) monta a pasta da app a partir de um runtime Electron 45.5.0: defina `NEXUS_ELECTRON_RUNTIME=/pasta/do/runtime` e `NEXUS_WIN_MODULES=/pasta/node_modules-win` (módulos preparados para Windows), ou coloque-os em `~/muse-studio-runtimes/`.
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

**570 testes** automatizados (núcleo, Guardian, Time Machine, ponte, segredos/exportação, PTY, i18n, contraste medido, contratos de interface e de privacidade, auditoria adversarial), todos verdes, mais um **E2E real** dos 20 fluxos principais conduzido por CDP contra a aplicação verdadeira — incluindo uma tarefa real à Muse com alteração de arquivo verificada (`docs/FOUNDATION_QUALITY_LAB.md`, harness em `src/tests/ql/`). A classificação honesta das suítes (contrato vs comportamental vs medição, simulado vs real) está nesse documento.

## Estrutura do repositório

| Pasta | Conteúdo |
|---|---|
| `src/` | A aplicação (main, preload, renderer, core, testes, ferramentas) |
| `bridge/` | O watcher da ponte + script de arranque (copiar para a pasta da ponte) |
| `branding/` | Kit de marca completo: símbolo V, lockups, ícones SVG/PNG/ICO, manual de marca |
| `installer/` | Código-fonte do instalador (C# WinForms, sem dependências) + instruções de compilação |
| `docs/` | Relatórios FOUNDATION (6.1.0), auditoria de privacidade e documentos da geração 4.0 |
| `docs41/`, `docs50/` | Relatórios das gerações 4.1 e 5.0 |
| `docsV/` | A missão V (6.0.0): auditoria, design system, relatórios por marco, Quality Lab, changelog e manual |

## Documentação

- [Manual do usuário](docsV/MANUAL-V.md) · [Changelog](CHANGELOG.md)
- [Design System "Studio V"](docsV/DESIGN_SYSTEM.md) · [Manual de marca](branding/BRAND.md)
- FOUNDATION: [Guardian 2.0](docs/FOUNDATION_GUARDIAN.md) · [Time Machine 2.0](docs/FOUNDATION_TIME_MACHINE.md) · [Bridge 3.0](docs/FOUNDATION_BRIDGE.md) · [Privacidade](docs/FOUNDATION_PRIVACY.md) · [Terminal PTY](docs/FOUNDATION_TERMINAL.md) · [Quality Lab](docs/FOUNDATION_QUALITY_LAB.md) · [Relatório final](docs/FOUNDATION_FINAL_REPORT.md)
- [Visual Quality Lab](docsV/quality-lab/index.html) — antes/depois e auditorias medidas

## Limitações conhecidas

- Sem streaming de respostas nem métricas de tokens/modelo — o Gadget SDK não os expõe; cada envio à ponte está limitado a ~600 s (tarefas longas avançam por etapas encadeadas).
- O Guardian controla as operações mediadas pela IDE; **não** é uma sandbox sobre as ações que a própria Muse executa no dispositivo pareado através do Gadget SDK (ver `docs/FOUNDATION_GUARDIAN.md`).
- Executável não assinado; o ícone do ficheiro `.exe` no Explorer é o de base do Electron (atalhos, janela e barra de tarefas usam o símbolo V).
- Alguns fluxos com diálogos nativos do Windows (gravar o ZIP de exportação, escolher pasta) exigem a sessão interativa; a verificação automatizada desses pontos está registada como tal nos relatórios.
- O uso do Gadget SDK rege-se pelos termos do próprio SDK e destina-se à conta Muse do próprio utilizador (ver `docs/FOUNDATION_GADGET_SDK.md`).

## Créditos

Criado e mantido por **Vinícius Ribeiro Chaves** — [github.com/ViniRChaves](https://github.com/ViniRChaves) · SilverBadger Research.

**O Muse Studio V é um projeto independente. Não é feito, endossado nem patrocinado pela Meta.** Muse e Meta são marcas da Meta Platforms, Inc.; os nomes são usados apenas para descrever aquilo a que este projeto se liga.

Construído em colaboração com a **Muse** (Meta AI), que é também o agente a que a aplicação se liga. O símbolo V e o design system são obra original deste projeto. Monaco é © Microsoft (MIT); Electron é © OpenJS Foundation (MIT); xterm.js (MIT).

## Licença

[MIT](LICENSE) © 2026 Vinícius Ribeiro Chaves — use, modifique e distribua, mantendo o aviso de copyright. A licença MIT cobre o código deste repositório; o acesso ao serviço Muse e ao Gadget SDK rege-se pelos termos respetivos da Meta. Componentes de terceiros mantêm as suas licenças.
