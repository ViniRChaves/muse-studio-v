'use strict';
/* Camada de traducao da interface (FOUNDATION — i18n). Lingua-fonte: pt-BR.
   As chaves sao os textos originais em pt-BR; t() e o varredor de DOM
   traduzem apenas textos da interface. IDs persistidos, valores de opcoes
   e conteudo do utilizador nunca sao traduzidos. Cobertura: menus,
   definicoes, paineis e chrome principal (ver docs/FOUNDATION_I18N.md). */
const I18N = {
  en: {
    'Arquivo': 'File', 'Novo projeto…': 'New project…', 'Nova janela': 'New window', 'Novo arquivo': 'New file', 'Nova pasta': 'New folder', 'Abrir projeto/pasta…': 'Open project/folder…', 'Importar repositório Git…': 'Import Git repository…', 'Salvar': 'Save', 'Salvar como…': 'Save as…', 'Salvar todos': 'Save all', 'Fechar arquivo': 'Close file', 'Fechar todos os arquivos': 'Close all files', 'Voltar à Home': 'Back to Home', 'Fechar projeto': 'Close project', 'Configurações': 'Settings', 'Sair': 'Exit',
    'Editar': 'Edit', 'Desfazer': 'Undo', 'Refazer': 'Redo', 'Recortar': 'Cut', 'Copiar': 'Copy', 'Colar': 'Paste', 'Selecionar tudo': 'Select all', 'Localizar': 'Find', 'Substituir': 'Replace', 'Localizar em arquivos': 'Find in files', 'Formatar código': 'Format code',
    'Exibir': 'View', 'Home': 'Home', 'Explorador': 'Explorer', 'Pesquisa': 'Search', 'Sessões do agente': 'Agent sessions', 'Versões': 'Versions', 'Editor (modo IDE)': 'Editor (IDE mode)', 'Chat (modo Agente)': 'Chat (Agent mode)', 'Preview': 'Preview', 'Game Studio': 'Game Studio', 'Modo foco': 'Focus mode', 'Centro de tarefas': 'Task center', 'Paleta de comandos': 'Command palette', 'Centro de ferramentas': 'Tools center', 'Alternar barra lateral': 'Toggle sidebar', 'Alternar painel inferior': 'Toggle bottom panel', 'Restaurar layout': 'Restore layout', 'Tela cheia': 'Full screen',
    'Projeto': 'Project', 'Informações e configurações do projeto': 'Project info and settings', 'Executar e compilar (Build & Release)…': 'Build & Release…', 'Testar (Quality Lab)': 'Test (Quality Lab)', 'Criar checkpoint': 'Create checkpoint', 'Versões / restaurar checkpoint': 'Versions / restore checkpoint', 'Time Machine': 'Time Machine', 'Abrir no Explorer': 'Open in Explorer', 'Abrir terminal na pasta': 'Open terminal in folder', 'Renomear projeto': 'Rename project', 'Arquivar projeto': 'Archive project', 'Remover dos recentes': 'Remove from recents',
    'Agentes': 'Agents', 'Nova sessão Muse': 'New Muse session', 'Sessões': 'Sessions', 'Equipes e Autopilot': 'Teams and Autopilot', 'Tarefas no painel': 'Panel tasks', 'Histórico de execução': 'Run history', 'Centro de Tarefas global': 'Global Task Center',
    'Terminal': 'Terminal', 'Novo terminal': 'New terminal', 'Executar comando…': 'Run command…', 'Limpar terminal': 'Clear terminal',
    'Ferramentas': 'Tools', 'Skill Engine': 'Skill Engine', 'Extensões': 'Extensions', 'Memory Engine': 'Memory Engine', 'Automation Studio': 'Automation Studio', 'Quality Lab e Benchmark': 'Quality Lab and Benchmark', 'Central de ferramentas': 'Tools hub', 'Diagnóstico da ponte': 'Bridge diagnostics', 'Diagnóstico do sistema': 'System diagnostics',
    'Exportar': 'Export', 'Export Center…': 'Export Center…', 'Build & Release Center…': 'Build & Release Center…', 'Exportar projeto em ZIP': 'Export project as ZIP', 'Exportar somente código-fonte': 'Export source code only', 'Exportar assets': 'Export assets', 'Exportar conversas (Markdown)': 'Export conversations (Markdown)',
    'Ajuda': 'Help', 'Sobre o Muse Studio V': 'About Muse Studio V', 'Guia de boas-vindas': 'Welcome guide', 'Atalhos de teclado': 'Keyboard shortcuts', 'Manual rápido': 'Quick manual',
    'Todas': 'All', 'Aparência': 'Appearance', 'Editor': 'Editor', 'Agente (Muse)': 'Agent (Muse)', 'Geral': 'General', 'Notificações': 'Notifications', 'Dados e projeto': 'Data and project',
    'Tema': 'Theme', 'Cor de destaque': 'Accent color', 'Prata/Azul': 'Silver/Blue', 'Âmbar': 'Amber', 'Verde': 'Green', 'Violeta': 'Violet', 'Rosa': 'Pink', 'Tamanho da fonte da interface': 'UI font size', 'Cor personalizada (tema Custom)': 'Custom color (Custom theme)', 'Restaurar': 'Reset', 'Escala da interface': 'UI scale', 'Densidade': 'Density', 'Confortável': 'Comfortable', 'Compacta': 'Compact', 'Posição do chat': 'Chat position', 'Direita': 'Right', 'Esquerda': 'Left',
    'Fonte do editor': 'Editor font', 'Tamanho': 'Size', 'Quebra automática de linhas': 'Word wrap', 'Mini mapa': 'Minimap', 'Salvar automaticamente (1,5 s após escrever)': 'Auto save (1.5 s after typing)',
    'Checkpoint automático antes de cada tarefa': 'Automatic checkpoint before each task', 'Arrancar/reparar a ponte automaticamente': 'Start/repair the bridge automatically', 'Instruções personalizadas (acrescentadas a todas as tarefas)': 'Custom instructions (added to every task)',
    'Guardian — permissoes': 'Guardian — permissions', 'Perfil de permissao': 'Permission profile', 'Somente leitura': 'Read only', 'Workspace (padrao)': 'Workspace (default)', 'Desenvolvedor': 'Developer', 'Administrativo': 'Administrative', 'Personalizado': 'Custom',
    'Notificação do Windows quando uma tarefa termina': 'Windows notification when a task finishes', 'Idioma': 'Language', 'Diagnóstico da ponte': 'Bridge diagnostics', 'Paleta de comandos': 'Command palette', 'Centro (hub)': 'Center (hub)', 'Ir para arquivo': 'Go to file', 'Centro de Tarefas': 'Task Center', 'Export Center': 'Export Center', 'Gravar novo…': 'Record new…', 'Restaurar atalhos padrao': 'Restore default shortcuts', 'Notificacoes': 'Notifications', 'Abrir Centro de Notificacoes': 'Open Notification Center', 'Enviar notificacao de teste': 'Send test notification', 'Dados e projeto atual': 'Current data and project', 'Sem projeto aberto.': 'No project open.', 'Exportar configurações (JSON)': 'Export settings (JSON)', 'Importar configurações…': 'Import settings…', 'Limpar dados salvos do projeto atual…': 'Clear saved data for the current project…', 'Restaurar configurações padrao…': 'Restore default settings…', 'Fechar': 'Close', 'Fechar ✕': 'Close ✕', 'Cancelar': 'Cancel', 'Limpar': 'Clear', 'Atualizar': 'Refresh',
    'Problemas': 'Problems', 'Tarefas': 'Tasks', 'Linha do tempo': 'Timeline', 'Git': 'Git', 'Servidor': 'Server', '+ terminal': '+ terminal',
    'Início': 'Home', 'Projetos recentes': 'Recent projects', 'Mais recentes': 'Most recent', 'Nome': 'Name', 'Última atividade': 'Last activity', 'Lista': 'List', 'Atividade': 'Activity', 'Estado da ponte': 'Bridge status', 'Diagnóstico': 'Diagnostics', 'Recursos': 'Resources', 'Centro de ferramentas': 'Tools center', 'Começar': 'Get started', 'Abrir pasta…': 'Open folder…', 'Pesquisar configurações…': 'Search settings…', 'Pesquisar ou executar um comando…': 'Search or run a command…', 'Escreve um comando ou nome de arquivo…': 'Type a command or file name…', 'Arquivos': 'Files', 'Busca': 'Search', 'Carregando…': 'Loading…', 'Centro de Diagnostico': 'Diagnostics Center', 'Time Machine': 'Time Machine', 'Pular guia': 'Skip tour', 'Anterior': 'Previous', 'Próximo': 'Next', 'Exportar relatorio de diagnostico': 'Export diagnostics report', 'Abrir pasta de dados': 'Open data folder', 'Abrir pasta da ponte': 'Open bridge folder', 'Centro de Tarefas': 'Task Center'
  },
  es: {
    'Arquivo': 'Archivo', 'Novo projeto…': 'Nuevo proyecto…', 'Nova janela': 'Nueva ventana', 'Novo arquivo': 'Nuevo archivo', 'Nova pasta': 'Nueva carpeta', 'Abrir projeto/pasta…': 'Abrir proyecto/carpeta…', 'Importar repositório Git…': 'Importar repositorio Git…', 'Salvar': 'Guardar', 'Salvar como…': 'Guardar como…', 'Salvar todos': 'Guardar todo', 'Fechar arquivo': 'Cerrar archivo', 'Fechar todos os arquivos': 'Cerrar todos los archivos', 'Voltar à Home': 'Volver al inicio', 'Fechar projeto': 'Cerrar proyecto', 'Configurações': 'Configuración', 'Sair': 'Salir',
    'Editar': 'Editar', 'Desfazer': 'Deshacer', 'Refazer': 'Rehacer', 'Recortar': 'Cortar', 'Copiar': 'Copiar', 'Colar': 'Pegar', 'Selecionar tudo': 'Seleccionar todo', 'Localizar': 'Buscar', 'Substituir': 'Reemplazar', 'Localizar em arquivos': 'Buscar en archivos', 'Formatar código': 'Formatear código',
    'Exibir': 'Ver', 'Home': 'Inicio', 'Explorador': 'Explorador', 'Pesquisa': 'Búsqueda', 'Sessões do agente': 'Sesiones del agente', 'Versões': 'Versiones', 'Editor (modo IDE)': 'Editor (modo IDE)', 'Chat (modo Agente)': 'Chat (modo Agente)', 'Preview': 'Vista previa', 'Game Studio': 'Game Studio', 'Modo foco': 'Modo enfoque', 'Centro de tarefas': 'Centro de tareas', 'Paleta de comandos': 'Paleta de comandos', 'Centro de ferramentas': 'Centro de herramientas', 'Alternar barra lateral': 'Mostrar/ocultar barra lateral', 'Alternar painel inferior': 'Mostrar/ocultar panel inferior', 'Restaurar layout': 'Restaurar diseño', 'Tela cheia': 'Pantalla completa',
    'Projeto': 'Proyecto', 'Informações e configurações do projeto': 'Información y configuración del proyecto', 'Executar e compilar (Build & Release)…': 'Compilar (Build & Release)…', 'Testar (Quality Lab)': 'Probar (Quality Lab)', 'Criar checkpoint': 'Crear checkpoint', 'Versões / restaurar checkpoint': 'Versiones / restaurar checkpoint', 'Time Machine': 'Time Machine', 'Abrir no Explorer': 'Abrir en el Explorador', 'Abrir terminal na pasta': 'Abrir terminal en la carpeta', 'Renomear projeto': 'Renombrar proyecto', 'Arquivar projeto': 'Archivar proyecto', 'Remover dos recentes': 'Quitar de recientes',
    'Agentes': 'Agentes', 'Nova sessão Muse': 'Nueva sesión Muse', 'Sessões': 'Sesiones', 'Equipes e Autopilot': 'Equipos y Autopilot', 'Tarefas no painel': 'Tareas en el panel', 'Histórico de execução': 'Historial de ejecución', 'Centro de Tarefas global': 'Centro de Tareas global',
    'Terminal': 'Terminal', 'Novo terminal': 'Nueva terminal', 'Executar comando…': 'Ejecutar comando…', 'Limpar terminal': 'Limpiar terminal',
    'Ferramentas': 'Herramientas', 'Skill Engine': 'Skill Engine', 'Extensões': 'Extensiones', 'Memory Engine': 'Memory Engine', 'Automation Studio': 'Automation Studio', 'Quality Lab e Benchmark': 'Quality Lab y Benchmark', 'Central de ferramentas': 'Central de herramientas', 'Diagnóstico da ponte': 'Diagnóstico del puente', 'Diagnóstico do sistema': 'Diagnóstico del sistema',
    'Exportar': 'Exportar', 'Export Center…': 'Export Center…', 'Build & Release Center…': 'Build & Release Center…', 'Exportar projeto em ZIP': 'Exportar proyecto en ZIP', 'Exportar somente código-fonte': 'Exportar solo el código fuente', 'Exportar assets': 'Exportar assets', 'Exportar conversas (Markdown)': 'Exportar conversaciones (Markdown)',
    'Ajuda': 'Ayuda', 'Sobre o Muse Studio V': 'Acerca de Muse Studio V', 'Guia de boas-vindas': 'Guía de bienvenida', 'Atalhos de teclado': 'Atajos de teclado', 'Manual rápido': 'Manual rápido',
    'Todas': 'Todas', 'Aparência': 'Apariencia', 'Editor': 'Editor', 'Agente (Muse)': 'Agente (Muse)', 'Geral': 'General', 'Notificações': 'Notificaciones', 'Dados e projeto': 'Datos y proyecto',
    'Tema': 'Tema', 'Cor de destaque': 'Color de acento', 'Prata/Azul': 'Plata/Azul', 'Âmbar': 'Ámbar', 'Verde': 'Verde', 'Violeta': 'Violeta', 'Rosa': 'Rosa', 'Tamanho da fonte da interface': 'Tamaño de fuente de la interfaz', 'Cor personalizada (tema Custom)': 'Color personalizado (tema Custom)', 'Restaurar': 'Restablecer', 'Escala da interface': 'Escala de la interfaz', 'Densidade': 'Densidad', 'Confortável': 'Cómoda', 'Compacta': 'Compacta', 'Posição do chat': 'Posición del chat', 'Direita': 'Derecha', 'Esquerda': 'Izquierda',
    'Fonte do editor': 'Fuente del editor', 'Tamanho': 'Tamaño', 'Quebra automática de linhas': 'Ajuste de línea automático', 'Mini mapa': 'Minimapa', 'Salvar automaticamente (1,5 s após escrever)': 'Guardado automático (1,5 s después de escribir)',
    'Checkpoint automático antes de cada tarefa': 'Checkpoint automático antes de cada tarea', 'Arrancar/reparar a ponte automaticamente': 'Iniciar/reparar el puente automáticamente', 'Instruções personalizadas (acrescentadas a todas as tarefas)': 'Instrucciones personalizadas (añadidas a todas las tareas)',
    'Guardian — permissoes': 'Guardian — permisos', 'Perfil de permissao': 'Perfil de permisos', 'Somente leitura': 'Solo lectura', 'Workspace (padrao)': 'Workspace (predeterminado)', 'Desenvolvedor': 'Desarrollador', 'Administrativo': 'Administrativo', 'Personalizado': 'Personalizado',
    'Notificação do Windows quando uma tarefa termina': 'Notificación de Windows cuando termina una tarea', 'Idioma': 'Idioma', 'Diagnóstico da ponte': 'Diagnóstico del puente', 'Paleta de comandos': 'Paleta de comandos', 'Centro (hub)': 'Centro (hub)', 'Ir para arquivo': 'Ir al archivo', 'Centro de Tarefas': 'Centro de Tareas', 'Export Center': 'Export Center', 'Gravar novo…': 'Grabar nuevo…', 'Restaurar atalhos padrao': 'Restablecer atajos predeterminados', 'Notificacoes': 'Notificaciones', 'Abrir Centro de Notificacoes': 'Abrir el Centro de Notificaciones', 'Enviar notificacao de teste': 'Enviar notificación de prueba', 'Dados e projeto atual': 'Datos y proyecto actual', 'Sem projeto aberto.': 'Sin proyecto abierto.', 'Exportar configurações (JSON)': 'Exportar configuración (JSON)', 'Importar configurações…': 'Importar configuración…', 'Limpar dados salvos do projeto atual…': 'Borrar datos guardados del proyecto actual…', 'Restaurar configurações padrao…': 'Restablecer configuración predeterminada…', 'Fechar': 'Cerrar', 'Fechar ✕': 'Cerrar ✕', 'Cancelar': 'Cancelar', 'Limpar': 'Limpiar', 'Atualizar': 'Actualizar',
    'Problemas': 'Problemas', 'Tarefas': 'Tareas', 'Linha do tempo': 'Línea de tiempo', 'Git': 'Git', 'Servidor': 'Servidor', '+ terminal': '+ terminal',
    'Início': 'Inicio', 'Projetos recentes': 'Proyectos recientes', 'Mais recentes': 'Más recientes', 'Nome': 'Nombre', 'Última atividade': 'Última actividad', 'Lista': 'Lista', 'Atividade': 'Actividad', 'Estado da ponte': 'Estado del puente', 'Diagnóstico': 'Diagnóstico', 'Recursos': 'Recursos', 'Centro de ferramentas': 'Centro de herramientas', 'Começar': 'Empezar', 'Abrir pasta…': 'Abrir carpeta…', 'Pesquisar configurações…': 'Buscar en la configuración…', 'Pesquisar ou executar um comando…': 'Buscar o ejecutar un comando…', 'Escreve um comando ou nome de arquivo…': 'Escribe un comando o nombre de archivo…', 'Arquivos': 'Archivos', 'Busca': 'Búsqueda', 'Carregando…': 'Cargando…', 'Centro de Diagnostico': 'Centro de Diagnóstico', 'Time Machine': 'Time Machine', 'Pular guia': 'Saltar guía', 'Anterior': 'Anterior', 'Próximo': 'Siguiente', 'Exportar relatorio de diagnostico': 'Exportar informe de diagnóstico', 'Abrir pasta de dados': 'Abrir carpeta de datos', 'Abrir pasta da ponte': 'Abrir carpeta del puente', 'Centro de Tarefas': 'Centro de Tareas'
  }
};

let LANG = 'pt-BR';
function t(s) { if (LANG === 'pt-BR' || !s) return s; const d = I18N[LANG]; return (d && d[s]) || s; }
const _origText = new WeakMap(); const _origAttr = new WeakMap();
const SKIP_SEL = 'script, style, .monaco-editor, .xterm, #chat, #file-tabs, #pal-list, #np-list, #term-out';
function _translatable(node) { let el = node.nodeType === 3 ? node.parentElement : node; while (el) { if (el.matches && el.matches(SKIP_SEL)) return false; el = el.parentElement; } return true; }
function applyI18n(lang) {
  LANG = ['pt-BR', 'en', 'es'].includes(lang) ? lang : 'pt-BR';
  document.documentElement.lang = LANG;
  if (!document.body) return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue && n.nodeValue.trim() && _translatable(n)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    if (!_origText.has(n)) _origText.set(n, n.nodeValue);
    const orig = _origText.get(n); const key = orig.trim();
    const target = LANG === 'pt-BR' ? orig : (I18N[LANG][key] ? orig.replace(key, I18N[LANG][key]) : orig);
    if (n.nodeValue !== target) n.nodeValue = target;
  }
  document.querySelectorAll('[placeholder], [title]').forEach(el => {
    if (!_translatable(el)) return;
    for (const attr of ['placeholder', 'title']) {
      const cur = el.getAttribute(attr); if (!cur) continue;
      let store = _origAttr.get(el); if (!store) { store = {}; _origAttr.set(el, store); }
      if (!(attr in store)) store[attr] = cur;
      const orig = store[attr]; const key = orig.trim();
      const target = LANG === 'pt-BR' ? orig : (I18N[LANG][key] || orig);
      if (cur !== target) el.setAttribute(attr, target);
    }
  });
}
let _obs = null, _obsTimer = null;
function watchI18n() {
  if (_obs) return;
  _obs = new MutationObserver((muts) => {
    if (LANG === 'pt-BR') return;
    const relevant = muts.some(m => Array.from(m.addedNodes || []).some(n => n.nodeType === 1 && _translatable(n)));
    if (!relevant) return;
    clearTimeout(_obsTimer); _obsTimer = setTimeout(() => applyI18n(LANG), 250);
  });
  _obs.observe(document.body, { childList: true, subtree: true });
}
function setLang(lang) { applyI18n(lang); watchI18n(); if (typeof buildMenus === 'function') buildMenus(); }
