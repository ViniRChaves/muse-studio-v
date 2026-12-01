'use strict';
// Testes M1 (NEXUS): paginacao, checkpoints honestos, conflito por hash, ponte atomica/dedup.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-m1-'));
  const proj = path.join(tmp, 'proj'); fs.mkdirSync(proj, { recursive: true });
  // db: paginacao devolve as ULTIMAS, nao as primeiras
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  const p = db.addProject('proj', proj); const s = db.ensureSession(p.id, 'principal', 'Principal');
  for (let i = 1; i <= 250; i++) db.addMessage(p.id, s.id, 'user', 'msg-' + i, 't' + i);
  const page1 = db.listMessages(p.id, s.id);
  ok('db M1: pagina padrao = ultimas 100, ascendente', page1.length === 100 && page1[0].content === 'msg-151' && page1[99].content === 'msg-250');
  const page2 = db.listMessages(p.id, s.id, 100, page1[0].id);
  ok('db M1: pagina anterior via beforeId', page2.length === 100 && page2[0].content === 'msg-51' && page2[99].content === 'msg-150');
  db.close();
  // checkpoints: 6 MB ja nao e ignorado; acima do limite explicito vai para skipped
  fs.writeFileSync(path.join(proj, 'grande.bin'), Buffer.alloc(6 * 1024 * 1024, 7));
  fs.writeFileSync(path.join(proj, 'enorme.bin'), Buffer.alloc(8 * 1024 * 1024, 9));
  fs.writeFileSync(path.join(proj, 'pequeno.txt'), 'ola');
  const cps = require('../core/checkpoints');
  const base = path.join(tmp, 'data');
  const cp = cps.create(base, p.id, proj, 'm1');
  ok('checkpoints M1: ficheiro de 6 MB incluido', cp.files.some(f => f.rel === 'grande.bin'));
  ok('checkpoints M1: ficheiro acima do limite listado em skipped com motivo', cp.skipped.length === 1 && cp.skipped[0].rel === 'enorme.bin' && /limite/.test(cp.skipped[0].reason));
  ok('checkpoints M1: manifesto gravado contem skipped', JSON.parse(fs.readFileSync(path.join(base, 'checkpoints', String(p.id), cp.id, 'manifest.json'), 'utf8')).skipped.length === 1);
  // files: conflito por hash
  const F = require('../core/files');
  F.writeFile(proj, 'conf.txt', 'versao-1');
  const r1 = F.readFile(proj, 'conf.txt');
  ok('files M1: readFile devolve hash sha256', typeof r1.hash === 'string' && r1.hash.length === 64);
  F.writeFile(proj, 'conf.txt', 'versao-2-externa');
  let conflict = false; try { F.writeFile(proj, 'conf.txt', 'versao-3', r1.hash); } catch (e) { conflict = e.code === 'NEXUS_CONFLICT'; }
  ok('files M1: hash desatualizado lanca NEXUS_CONFLICT e nao sobrescreve', conflict && fs.readFileSync(path.join(proj, 'conf.txt'), 'utf8') === 'versao-2-externa');
  const r2 = F.readFile(proj, 'conf.txt');
  const w = F.writeFile(proj, 'conf.txt', 'versao-3', r2.hash);
  ok('files M1: hash atual grava e devolve novo hash', fs.readFileSync(path.join(proj, 'conf.txt'), 'utf8') === 'versao-3' && w.hash !== r2.hash);
  ok('files M1: escrita atomica nao deixa .nexus-tmp', !fs.readdirSync(proj).some(f => f.includes('.nexus-tmp')));
  // bridge: atomica + dedup + prompt longo intacto
  const { createBridgeClient } = require('../core/bridge');
  const bdir = path.join(tmp, 'bridge'); fs.mkdirSync(path.join(bdir, 'inbox'), { recursive: true });
  const bc = createBridgeClient(bdir);
  const longPrompt = 'X'.repeat(50000);
  const t1 = bc.sendTask({ projectKey: 'proj-1-principal', prompt: longPrompt, context: 'ctx', timeoutSec: 1800 });
  const saved = JSON.parse(fs.readFileSync(path.join(bdir, 'inbox', t1.id + '.json'), 'utf8'));
  ok('bridge M1: prompt de 50000 chars gravado intacto', saved.prompt.length === 50000 && saved.timeoutSec === 600 && !!saved.fingerprint);
  const t2 = bc.sendTask({ projectKey: 'proj-1-principal', prompt: longPrompt, context: 'ctx', timeoutSec: 1800 });
  ok('bridge M1: tarefa identica deduplicada', t2.deduplicated === true && t2.id === t1.id && fs.readdirSync(path.join(bdir, 'inbox')).filter(f => f.endsWith('.json')).length === 1);
  ok('bridge M1: nenhum .tmp residual na inbox', !fs.readdirSync(path.join(bdir, 'inbox')).some(f => f.endsWith('.tmp')));
  console.log('\nRESULTADO M1: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO M1', e); process.exit(2); });
