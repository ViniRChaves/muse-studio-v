# V9 — Segurança, regressão, empacotamento e entrega do Muse Studio V

## Segurança (verificado)
- Electron: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` nas duas janelas; superfície IPC só via preload `window.studio`.
- Guardian intacto: validação de raízes registadas, `resolveInside`, checkpoints — coberto pela suite (m2 e seguintes).
- Varredura de segredos no código-fonte: nenhum padrão de chave/token encontrado. Exportações excluem segredos por padrão (regex SECRET_FILE intacta).
- Ponte Muse: local, por arquivos, sem exposição de rede (desenho inalterado). Sem APIs pagas, sem mexer na autenticação oficial.
- Executável **não assinado** digitalmente (declarado; o SmartScreen pode pedir confirmação).

## Regressão
- Suite completa final: **396/396** (316 herdados + 80 dos marcos V2–V8), exit 0, sobre a fonte final.

## Empacotamento
- Kit **`Desktop\Desktop\MUSE-STUDIO-V\`**: `App\` (build final), `Instalar Muse Studio V.exe` (compilado de installer/InstalarNexus.cs atualizado), `MANUAL-V.md`, `CHANGELOG-V.md`, `Muse-Studio-V-portatil.zip` (103,7 MB, gerado e verificado).
- Instalador V: nome e textos "Muse Studio V" em pt-BR, **limpa a pasta de instalação antes de copiar** (higiene: a instalação antiga tinha 283 MB de resíduos; a nova tem 243,2 MB), cria atalhos "Muse Studio V" (Área de Trabalho + Menu Iniciar) e remove os atalhos "Muse Studio Nexus", DisplayName/DisplayVersion 6.0.0 no registo. **Identificadores preservados** (pasta `Programs\Muse Studio Nexus`, chave de registo, pasta de dados `%APPDATA%\muse-studio`) — compatibilidade total com as versões anteriores.
- Executável renomeado para **`Muse Studio V.exe`** (passo de empacotamento pós-build; builds futuros repetem o rename).
- **Instalação executada**: processos fechados, instalador /auto exit 0, `package.json` instalado = 6.0.0, só o exe novo presente, atalho novo criado e antigo removido.
- Ícones: atalhos, janela e barra de tarefas usam o símbolo V (ICO/PNG do kit de marca). O ícone do arquivo .exe no Explorer é o do binário Electron de base (a embalagem não usa rcedit) — limitação registada.
- Rollback: kit 5.0.1 intacto em `Desktop\Desktop\MUSE-STUDIO-NEXUS-50\` + backup pré-V em `~/backups/muse-studio-v-pre-20261201/` (fonte + BD consistente, 2 projetos/28 definições).

## Aceitação A–K sobre a versão INSTALADA (via CDP, sessão do Windows bloqueada)
- **A Identidade ✓** — título "Muse Studio V", appInfo 6.0.0, marca + chip 6.0.
- **B Navegação ✓** — Home → projeto → Home (a transição é assíncrona; a primeira leitura síncrona correu à frente dela).
- **C Editor ✓** — abas, breadcrumbs, Problemas com marcador real (selo 1, status "1 erro(s)"), limpeza depois.
- **D Muse ✓** — tarefa real pela ponte, estado done, nonce STUDIOV-V9 devolvido exato.
- **E Vários projetos ✓** — Projetinho ↔ projeto-demo, sessão e abas preservadas.
- **F Exportação ◐** — pré-visualização verificada (85 arquivos, 464 093 bytes, exclusões aplicadas); o ZIP final exige o diálogo nativo de salvar, não executável com a sessão bloqueada. Núcleo coberto pela suite.
- **G Temas ✓** — os 5 temas na instalada, `--bg` computado correto em todos; reposto o claro.
- **H Layout ✓** — densidade compacta persiste após reiniciar a app; preferências dele intactas (tema claro, acento rose); reposto confortável no fim.
- **I Ferramentas ✓** — Hub Agentes renderiza, Diagnóstico abre, modo Game Studio engata e volta a IDE.
- **J Recuperação ✓** — modificação externa detetada ("monitoramento: alterado index.html", aba marcada), app responsiva, arquivo reposto byte a byte.
- **K Usabilidade ◐** — o fluxo criar→editar→Muse→exportar foi provado por partes (criação de projeto exige o diálogo nativo de pasta no arranque do fluxo — mesma limitação de sessão do F; o caminho de criação não foi alterado pela missão V além do estilo).

## Limitações finais (declaradas)
- Capturas de píxeis da build final pendentes (sessão hidden) — a verificação foi por DOM/estilos computados, como registado desde o V3.
- Sem streaming/tokens/modelo (SDK), ~600 s por envio, terminal sem PTY, exe não assinado, ícone do .exe no Explorer é o de base do Electron.
- Dívida registada no V8: varredura total da escala tipográfica e fusão do cabeçalho numa linha (adiada com razão).
- Se fixou a app na barra de tarefas antes, o atalho fixado aponta para o exe antigo: desfixar e fixar a partir do novo atalho.
