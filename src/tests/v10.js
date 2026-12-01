'use strict';
/* MUSE STUDIO V — pos-entrega: F11 nativo, atalhos de editor, codigo sem dados pessoais */
const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..');
const main = fs.readFileSync(path.join(R, 'main.js'), 'utf8');
const pre = fs.readFileSync(path.join(R, 'preload.js'), 'utf8');
const js = fs.readFileSync(path.join(R, 'renderer', 'app.js'), 'utf8');
const ctx = fs.readFileSync(path.join(R, 'core', 'context.js'), 'utf8');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
ok('F11: IPC nativa de tela cheia no main', main.includes("H('studio:toggle-fullscreen'") && main.includes('setFullScreen(!w.isFullScreen())'));
ok('F11: preload expoe toggle/isFullscreen', pre.includes('toggleFullscreen:') && pre.includes('isFullscreen:'));
ok('F11: renderer usa a IPC (com fallback DOM)', js.includes('window.studio.toggleFullscreen()'));
ok('editor: acoes estilo VS Code registadas', ['v.uppercase', 'v.lowercase', 'v.joinlines', 'v.duplicateline', 'v.sortlines', 'v.trimtrailing'].every(id => js.includes("id: '" + id + "'")));
ok('editor: atalhos documentados no modal de ajuda', js.includes('Ctrl+Shift+U MAIUSCULAS') && js.includes('Alt+J juntar linhas'));
const PII_RX = [/\/home\/[a-z0-9._-]+\//i, /[A-Za-z]:\\Users\\[^\\\s'"]+/i, /DESKTOP-[A-Z0-9]{4,}/];
const semPII = (t) => !PII_RX.some(rx => rx.test(t));
ok('privacidade: context.js sem nome de dispositivo pessoal', semPII(ctx));
ok('privacidade: nenhum caminho pessoal no codigo-fonte da app', semPII(fs.readFileSync(path.join(R, 'tools', 'perf.js'), 'utf8')) && semPII(fs.readFileSync(path.join(R, 'tools', 'live-teams-test.js'), 'utf8')));
let padroesLocais = []; try { padroesLocais = JSON.parse(fs.readFileSync(path.join(__dirname, 'private-patterns.local.json'), 'utf8')); } catch (e) {}
ok('privacidade: padroes locais (ficheiro nao rastreado) ausentes do codigo', padroesLocais.every(p => !ctx.includes(p) && !main.includes(p) && !js.includes(p)));
console.log('\nRESULTADO V10: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
