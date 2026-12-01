'use strict';
// Testes N4 (4.1): Memory Engine 2.0 (global, dedup, substituicao, obsoletos,
// segredos recusados, saude) e Skill Engine 2.0 (manifesto, validacao,
// sugestoes, autotestes e novas ferramentas).
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-n4-'));
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  const projDir = path.join(tmp, 'proj'); fs.mkdirSync(projDir, { recursive: true });
  const p = db.addProject('proj', projDir);
  const E = require('../core/context-engine');
  const m1 = E.addMemory(db.raw, p.id, 'decisao', 'Stack', 'Usar Electron com SQLite', 'utilizador');
  const m2 = E.addMemory(db.raw, p.id, 'decisao', 'Stack', 'Usar Electron com SQLite', 'utilizador');
  ok('memoria: duplicado exato deduplicado', m2.deduped === true && E.listMemory(db.raw, p.id).length === 1);
  const m3 = E.addMemory(db.raw, p.id, 'decisao', 'Stack', 'Usar Tauri com SQLite em vez de Electron', 'utilizador');
  const list1 = E.listMemory(db.raw, p.id);
  ok('memoria: decisao nova substitui a antiga (antiga obsoleta, fora das ativas)', list1.length === 1 && list1[0].id === m3.id && m3.superseded === m1.id);
  let secretBlocked = false; try { E.addMemory(db.raw, p.id, 'nota', 'chave', 'api' + '_key: ' + 'fixture'.padEnd(12, '0'), 'utilizador'); } catch (e) { secretBlocked = /segredo/.test(e.message); }
  ok('memoria: conteudo com segredo recusado', secretBlocked);
  E.addMemory(db.raw, 0, 'convencao', 'Idioma', 'Responder sempre em portugues', 'utilizador');
  const pack = E.buildTaskContext(db.raw, p, 'continuar o trabalho');
  ok('memoria: contexto inclui memoria global marcada', /Memoria global/.test(pack.text) && /Responder sempre em portugues/.test(pack.text));
  const ob = E.markObsolete(db.raw, m3.id);
  ok('memoria: marcar obsoleto retira do contexto', ob.status === 'obsoleta' && !/Tauri com SQLite/.test(E.buildTaskContext(db.raw, p, 'stack').text));
  const h = E.memoryHealth(db.raw, p.id);
  ok('memoria: saude reporta ativas/obsoletas/globais', h.obsoletas >= 2 && h.globais === 1 && h.ativas >= 1);
  db.close();
  // skills 2.0
  const SK = require('../core/skills');
  const skillsDir = path.join(__dirname, '..', 'skills');
  const all = SK.listSkills(skillsDir);
  ok('skills: 16 skills com categoria e manifesto 2.0', all.length === 16 && all.every(x => x.category) && all.find(x => x.id === 'game-2d').dependencies.includes('pixel-art'));
  const v = SK.validateSkill(skillsDir, 'data-analysis');
  ok('skills: validacao de manifesto passa', v.ok === true);
  const sug = SK.suggestSkills(skillsDir, 'analisar um csv de vendas com estatisticas');
  ok('skills: sugestao por tarefa encontra data-analysis', sug.length > 0 && sug[0].id === 'data-analysis');
  const t = await SK.testSkill(skillsDir, 'data-analysis');
  ok('skills: autoteste real executado e aprovado', t.selftest.ran === true && t.selftest.ok === true);
  const t2 = await SK.testSkill(skillsDir, 'research');
  ok('skills: sem autoteste declara-o (nao simula)', t2.selftest.ran === false && /manifesto/.test(t2.selftest.reason));
  // novas ferramentas executaveis
  const csvFile = path.join(tmp, 'd.csv'); fs.writeFileSync(csvFile, 'nome,valor\nana,10\nbob,20\n');
  const r1 = await SK.runSkillScript(skillsDir, 'data-analysis', 'csv-to-json.js', [csvFile], tmp);
  ok('ferramenta csv-to-json: converte com tipos numericos', r1.ok && /"valor": 20/.test(r1.out) && /"count": 2/.test(r1.out));
  const PNG = require('../core/png');
  const pngFile = path.join(tmp, 'x.png'); fs.writeFileSync(pngFile, PNG.encodePNG(4, 3, Buffer.alloc(4 * 3 * 4, 255)));
  const r2 = await SK.runSkillScript(skillsDir, 'image-tools', 'png-info.js', [pngFile], tmp);
  ok('ferramenta png-info: le dimensoes reais do IHDR', r2.ok && /"largura": ?4/.test(r2.out) && /"altura": ?3/.test(r2.out));
  console.log('\nRESULTADO N4: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO N4', e); process.exit(2); });
