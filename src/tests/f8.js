'use strict';
/* FOUNDATION F8 — Instalacao profissional: nenhum caminho de maquina no
   codigo distribuido, instalador portavel, assistente de primeira
   execucao ligado, consistencia de versao. */
const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..'); const ROOT = path.join(R, '..');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const MACHINE = /vinic|327RRN3/i;
function scan(rel) { const p = path.join(R, rel); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; }
const codeFiles = ['main.js', 'preload.js', path.join('renderer', 'app.js'), path.join('renderer', 'index.html')];
for (const d of fs.readdirSync(path.join(R, 'core'))) if (d.endsWith('.js')) codeFiles.push(path.join('core', d));
let dirty = [];
for (const f of codeFiles) if (MACHINE.test(scan(f))) dirty.push(f);
ok('sem literais de maquina no codigo da app (' + codeFiles.length + ' ficheiros)', dirty.length === 0);
const watcher = fs.readFileSync(path.join(ROOT, 'bridge', 'bridge-watcher.js'), 'utf8');
ok('watcher da ponte sem literais de maquina', !MACHINE.test(watcher));
const inst = fs.readFileSync(path.join(ROOT, 'installer', 'InstalarNexus.cs'), 'utf8');
ok('instalador deriva o destino de GetFolderPath', inst.includes('GetFolderPath'));
ok('instalador sem literais de maquina', !MACHINE.test(inst));
ok('instalador: origem relativa (pasta App ao lado)', inst.includes('BaseDirectory'));
const html = scan(path.join('renderer', 'index.html')); const app = scan(path.join('renderer', 'app.js'));
ok('cartao de primeiros passos presente na Home', html.includes('id="firstrun-card"'));
ok('primeiros passos: estado persistido (firstrun_done)', app.includes("settingsGet('firstrun_done'") && app.includes("settingsSet('firstrun_done', '1')"));
ok('primeiros passos: botoes reais (diagnostico/novo/abrir)', app.includes("$('#fr-diag')") && app.includes("$('#fr-new')") && app.includes("$('#fr-open')"));
const pkg = JSON.parse(fs.readFileSync(path.join(R, 'package.json'), 'utf8'));
ok('versao do pacote = 6.2.1 (release POLISH & RELIABILITY)', pkg.version === '6.2.1');
ok('DisplayVersion do instalador acompanha o pacote', inst.includes('"DisplayVersion", "' + pkg.version + '"'));
ok('documentacao de compilacao do instalador existe', fs.existsSync(path.join(ROOT, 'installer', 'README.md')));
console.log('\nRESULTADO F8: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
