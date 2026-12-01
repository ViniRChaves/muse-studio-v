'use strict';
// Testes M7 (NEXUS): identidade, acessibilidade, desempenho basico e os dois
// adiamentos resolvidos (view state do Monaco, indexacao automatica).
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const srcDir = path.join(__dirname, '..');
  const { pngSize, isPNG } = require('../core/png');
  const icon = fs.readFileSync(path.join(srcDir, 'assets', 'icon-512.png'));
  ok('icone: PNG original 512x512 valido', isPNG(icon) && pngSize(icon).width === 512);
  ok('icone: tamanhos 256/64/16 gerados', [256, 64, 16].every(s => pngSize(fs.readFileSync(path.join(srcDir, 'assets', 'icon-' + s + '.png'))).width === s));
  const html = fs.readFileSync(path.join(srcDir, 'renderer', 'index.html'), 'utf8');
  ok('marca: cabecalho Muse Studio V com simbolo V SVG proprio (sem mascote)', html.includes('Muse Studio V') && html.includes('M5 6 H17 L32 43') && !html.includes('logo-svg'));
  const css = fs.readFileSync(path.join(srcDir, 'renderer', 'style.css'), 'utf8');
  ok('a11y: foco visivel definido', css.includes(':focus-visible'));
  ok('a11y: prefers-reduced-motion respeitado', css.includes('prefers-reduced-motion'));
  ok('temas: dark/light/oled presentes', css.includes('data-theme="oled"') && css.includes('data-theme="light"'));
  const appJs = fs.readFileSync(path.join(srcDir, 'renderer', 'app.js'), 'utf8');
  ok('monaco: view state guardado e restaurado', appJs.includes('saveViewState') && appJs.includes('restoreViewState'));
  const mainJs = fs.readFileSync(path.join(srcDir, 'main.js'), 'utf8');
  ok('contexto: indexacao automatica em segundo plano com definicao', mainJs.includes('ctx_auto_index') && mainJs.includes('autoIndex'));
  // desempenho basico (limites generosos; numeros reais vao no relatorio via tools/perf.js)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-m7-'));
  const proj = path.join(tmp, 'proj');
  for (let d = 0; d < 6; d++) { const dir = path.join(proj, 'm' + d); fs.mkdirSync(dir, { recursive: true }); for (let f = 0; f < 30; f++) fs.writeFileSync(path.join(dir, 'f' + f + '.js'), 'const v' + f + ' = ' + f + '; // marcador pesquisavel ' + d + '\n'); }
  const files = require('../core/files');
  const t0 = Date.now(); const lvl = files.listDir(proj, '.'); const dtList = Date.now() - t0;
  ok('perf: listDir devolve 1 nivel (6 pastas) sem varrer tudo', lvl.length === 6 && dtList < 3000);
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  const p = db.addProject('proj', proj);
  const ctx = require('../core/context-engine');
  const t1 = Date.now(); const r = ctx.indexProject(db.raw, p); const dtIdx = Date.now() - t1;
  ok('perf: indexar 180 ficheiros abaixo de 10s', r.indexed === 180 && dtIdx < 10000);
  const t2 = Date.now(); const hits = ctx.searchFiles(db.raw, p.id, 'marcador pesquisavel'); const dtSearch = Date.now() - t2;
  ok('perf: pesquisa FTS responde abaixo de 2s com resultados', hits.length > 0 && dtSearch < 2000);
  const sess = db.ensureSession(p.id, 'main', 'P');
  for (let i = 0; i < 1000; i++) db.addMessage(p.id, sess.id, 'user', 'm' + i);
  const page = db.listMessages(p.id, sess.id, 50);
  ok('historico: pagina mais recente correta (m999 no fim)', page.length === 50 && page[49].content === 'm999');
  db.close();
  console.log('\nRESULTADO M7: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO M7', e); process.exit(2); });
