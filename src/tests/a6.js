'use strict';
// Testes A6 (5.0): notificacoes persistidas, limpeza por prefixo,
// Settings 2.0 (pesquisa, exportar/importar, repor), atalhos remapeaveis.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(() => {
  const { openDb } = require('../core/db');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-a6-'));
  const db = openDb(path.join(tmp, 't.db'));
  db.addNotification('sucesso', 'Build OK', 'detalhes', 3);
  db.addNotification('erro', 'Bloqueio', 'etapa 2', 3);
  ok('notificacoes gravadas e nao lidas contadas', db.listNotifications(10).length === 2 && db.unreadNotifications() === 2);
  db.markNotificationsRead();
  ok('marcar como lidas zera o contador', db.unreadNotifications() === 0);
  db.clearNotifications();
  ok('limpar esvazia o centro', db.listNotifications(10).length === 0);
  db.setSetting('tabs:27', 'x'); db.setSetting('pinned:27', 'y'); db.setSetting('tabs:28', 'z');
  const n = db.deleteSettingsByPrefix('tabs:27');
  ok('limpeza por prefixo apaga so o projeto alvo', n === 1 && db.getSetting('tabs:27') == null && db.getSetting('tabs:28') === 'z');
  db.close();
  const R = path.join(__dirname, '..', 'renderer');
  const app = fs.readFileSync(path.join(R, 'app.js'), 'utf8');
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
  ok('sino com contador e painel no cabecalho', html.includes('id="btn-bell"') && html.includes('id="notify-panel"') && app.includes('async function renderNotifyPanel'));
  ok('tarefas longas geram notificacao persistida e do Windows', main.includes("addNotification('sucesso'") && main.includes("addNotification('erro'"));
  ok('exportacoes e builds registam notificacao', app.includes("notifyUser('sucesso', 'Exportacao concluida'") && app.includes("'Build: ' + r.label"));
  ok('Settings 2.0: pesquisa, exportar, importar, repor, limpar projeto', app.includes('set-search') && app.includes('set-export') && app.includes('set-import-file') && app.includes('set-reset') && app.includes('settingsDeletePrefix'));
  ok('atalhos remapeaveis com captura real de combinacao', app.includes('SC_DEFAULTS') && app.includes('function comboOf') && app.includes('function scMatches') && main.includes('studio:settings-delete-prefix'));
  ok('painel de notificacoes antes do script', html.indexOf('id="notify-panel"') < html.indexOf('app.js'));
  console.log('\nRESULTADO A6: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})();
