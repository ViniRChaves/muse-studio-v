'use strict';
// Medicoes de desempenho NEXUS (M7): explorador preguicoso vs varrimento total
// da v3, indice de contexto e paginacao de mensagens. Numeros reais, nesta maquina.
const fs = require('fs'); const os = require('os'); const path = require('path');
function time(fn) { const t0 = process.hrtime.bigint(); const r = fn(); return { ms: Number(process.hrtime.bigint() - t0) / 1e6, r }; }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-perf-'));
  const proj = path.join(tmp, 'proj');
  let files = 0;
  for (let d = 0; d < 12; d++) { const dir = path.join(proj, 'mod' + d); fs.mkdirSync(dir, { recursive: true }); for (let f = 0; f < 50; f++) { fs.writeFileSync(path.join(dir, 'f' + f + '.js'), 'const x' + f + ' = ' + f + '; // funcao util numero ' + f + ' do modulo ' + d + '\n'); files++; } }
  fs.writeFileSync(path.join(proj, 'raiz.js'), '// raiz\n');
  console.log('Fixture:', files + 1, 'ficheiros em 12 pastas');
  const nexusFiles = require('../core/files');
  const lazy = time(() => nexusFiles.listDir(proj, '.'));
  console.log('NEXUS listDir (1 nivel):', lazy.ms.toFixed(2), 'ms,', lazy.r.length, 'entradas');
  let v3 = null; try { v3 = require(process.env.NEXUS_PERF_V3_PATH || './v3-indisponivel'); } catch (e) {}
  if (v3) { const full = time(() => v3.listTree(proj)); console.log('v3 listTree (varrimento total):', full.ms.toFixed(2), 'ms,', full.r.length, 'entradas'); console.log('Racio varrimento/lazy:', (full.ms / Math.max(lazy.ms, 0.01)).toFixed(1) + 'x'); } else console.log('v3 listTree: nao medido (modulo indisponivel)');
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 'p.db'));
  const p = db.addProject('proj', proj);
  const ctx = require('../core/context-engine');
  const idx = time(() => ctx.indexProject(db.raw, p));
  console.log('Context Engine indexProject:', idx.ms.toFixed(1), 'ms,', JSON.stringify(idx.r));
  const idx2 = time(() => ctx.indexProject(db.raw, p));
  console.log('Reindexacao sem alteracoes:', idx2.ms.toFixed(1), 'ms,', JSON.stringify(idx2.r));
  const srch = time(() => ctx.searchFiles(db.raw, p.id, 'funcao util modulo'));
  console.log('Pesquisa FTS:', srch.ms.toFixed(2), 'ms,', srch.r.length, 'resultados');
  const sess = db.ensureSession(p.id, 'main', 'Principal');
  for (let i = 0; i < 5000; i++) db.addMessage(p.id, sess.id, i % 2 ? 'assistant' : 'user', 'mensagem numero ' + i);
  const page = time(() => db.listMessages(p.id, sess.id, 100));
  console.log('listMessages ultima pagina (5000 msgs):', page.ms.toFixed(2), 'ms,', page.r.length, 'mensagens, primeira =', JSON.stringify(page.r[0].content));
  db.close();
})().catch(e => { console.error('ERRO PERF', e); process.exit(2); });
