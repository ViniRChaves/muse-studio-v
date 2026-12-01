'use strict';
// Testes N7 (4.1): Automation Studio (gatilhos, limites, registo), Benchmark
// (pontuacao verificavel e relatorio) e Performance Lab (projeto grande).
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-n7-'));
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  const projDir = path.join(tmp, 'proj'); fs.mkdirSync(projDir, { recursive: true });
  const p = db.addProject('proj', projDir);
  const A = require('../core/automation');
  const a1 = A.create(db.raw, p.id, { name: 'Intervalo 30', triggerType: 'intervalo', triggerCfg: { minutes: 30 }, actionType: 'checkpoint', maxPerDay: 2 });
  const now = Date.now();
  ok('automacao: intervalo dispara na primeira avaliacao', A.evaluate(db.raw, a1, { now, fileMtime: () => null, openedProjectIds: new Set(), sessionTag: 's1' }).fire === true);
  const a1b = A.list(db.raw, p.id).find(x => x.id === a1.id);
  ok('automacao: intervalo nao redispara antes de decorrer', A.evaluate(db.raw, a1b, { now: now + 5 * 60000, fileMtime: () => null, openedProjectIds: new Set(), sessionTag: 's1' }).fire === false);
  ok('automacao: intervalo volta a disparar depois do prazo', A.evaluate(db.raw, a1b, { now: now + 31 * 60000, fileMtime: () => null, openedProjectIds: new Set(), sessionTag: 's1' }).fire === true);
  A.logRun(db.raw, a1.id, 'OK: teste'); A.logRun(db.raw, a1.id, 'OK: teste 2');
  const a1c = A.list(db.raw, p.id).find(x => x.id === a1.id);
  ok('automacao: limite diario bloqueia (max 2)', A.evaluate(db.raw, a1c, { now: now + 90 * 60000, fileMtime: () => null, openedProjectIds: new Set(), sessionTag: 's1' }).fire === false && A.listRuns(db.raw, a1.id).length === 2);
  const watch = path.join(projDir, 'vigiado.txt'); fs.writeFileSync(watch, 'v1');
  const a2 = A.create(db.raw, p.id, { name: 'Vigia', triggerType: 'ficheiro-alterado', triggerCfg: { rel: 'vigiado.txt' }, actionType: 'indexar' });
  const mt = () => fs.statSync(watch).mtimeMs;
  ok('automacao: ficheiro — primeira avaliacao regista base sem disparar', A.evaluate(db.raw, a2, { now, fileMtime: mt, openedProjectIds: new Set(), sessionTag: 's1' }).fire === false);
  await new Promise(r => setTimeout(r, 20)); fs.writeFileSync(watch, 'v2 alterado');
  const a2b = A.list(db.raw, p.id).find(x => x.id === a2.id);
  ok('automacao: ficheiro alterado dispara', A.evaluate(db.raw, a2b, { now: Date.now(), fileMtime: mt, openedProjectIds: new Set(), sessionTag: 's1' }).fire === true);
  const a3 = A.create(db.raw, p.id, { name: 'Ao abrir', triggerType: 'ao-abrir-projeto', actionType: 'checkpoint' });
  ok('automacao: ao abrir dispara uma vez por sessao', A.evaluate(db.raw, a3, { now, fileMtime: () => null, openedProjectIds: new Set([p.id]), sessionTag: 's1' }).fire === true && A.evaluate(db.raw, A.list(db.raw, p.id).find(x => x.id === a3.id), { now, fileMtime: () => null, openedProjectIds: new Set([p.id]), sessionTag: 's1' }).fire === false);
  let badTrig = false; try { A.create(db.raw, p.id, { name: 'x', triggerType: 'magia', actionType: 'checkpoint' }); } catch (e) { badTrig = true; }
  ok('automacao: gatilho invalido rejeitado', badTrig);
  // benchmark
  const B = require('../core/benchmark');
  ok('benchmark: 5 configuracoes e 3 tarefas padrao', B.CONFIGS.length === 5 && B.TASKS.length === 3);
  const bp = path.join(tmp, 'benchproj'); fs.mkdirSync(path.join(bp, 'src'), { recursive: true }); fs.mkdirSync(path.join(bp, 'tests'), { recursive: true });
  fs.writeFileSync(path.join(bp, 'src', 'util.js'), 'function somar(a, b) { return a + b; }\nmodule.exports = { somar };\n');
  fs.writeFileSync(path.join(bp, 'tests', 'util.test.js'), 'const { somar } = require("../src/util"); if (somar(2, 3) !== 5) { console.error("falhou"); process.exit(1); } console.log("ok");\n');
  const sc = B.scoreSubmission(bp, B.TASKS[1], { durationSec: 30 });
  ok('benchmark: pontuacao completa com ficheiros e teste a passar', sc.filesOk === 2 && sc.testsOk === true && sc.score >= 95);
  const sc2 = B.scoreSubmission(bp, B.TASKS[2], null);
  ok('benchmark: ficheiro em falta pontua menos', sc2.filesOk === 0 && sc2.score < sc.score);
  B.record(db.raw, 'code-com-contexto', 'funcao-util', { durationSec: 30, filesOk: sc.filesOk, testsOk: sc.testsOk, score: sc.score });
  const rep = B.report(db.raw);
  ok('benchmark: relatorio agrega por configuracao', rep.length === 1 && rep[0].config === 'code-com-contexto' && rep[0].avgScore === sc.score);
  db.close();
  // performance: projeto com milhares de ficheiros
  const big = path.join(tmp, 'big'); fs.mkdirSync(big);
  for (let d = 0; d < 30; d++) { const dir = path.join(big, 'mod' + d); fs.mkdirSync(dir); for (let f = 0; f < 100; f++) fs.writeFileSync(path.join(dir, 'f' + f + '.js'), 'function x' + f + '() { return ' + f + '; }\n'); }
  const { openDb: openDb2 } = require('../core/db');
  const db2 = openDb2(path.join(tmp, 'big.db'));
  const pb = db2.addProject('big', big);
  const E = require('../core/context-engine'); const F = require('../core/files'); const P = require('../core/perf');
  const li = P.timeIt(() => F.listDir(big, '.').length);
  const ix = P.timeIt(() => E.indexProject(db2.raw, pb));
  const ix2 = P.timeIt(() => E.indexProject(db2.raw, pb));
  ok('perf: projeto de 3000 ficheiros — listDir e indexacao funcionam com tempos registados', li.result === 30 && ix.result.indexed === 3000 && typeof ix.ms === 'number' && ix2.ms <= ix.ms + 1);
  const sr = P.timeIt(() => E.searchFiles(db2.raw, pb.id, 'function x42', 5));
  ok('perf: pesquisa no indice grande responde', sr.result.length > 0);
  db2.close();
  console.log('\nRESULTADO N7: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO N7', e); process.exit(2); });
