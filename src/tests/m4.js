'use strict';
// Testes M4 (NEXUS): Skill Engine — catalogo real, contexto injetado,
// scripts executados de verdade, historico e seguranca de identificadores.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const SK = require('../core/skills');
  const bundled = path.join(__dirname, '..', 'skills');
  const list = SK.listSkills(bundled);
  ok('catalogo: pelo menos 15 skills incluidas', list.length >= 15);
  ok('catalogo: metadados lidos do frontmatter', list.every(s => s.name && s.version && s.body.length > 30));
  ok('catalogo: areas pedidas presentes', ['web-dev', 'game-2d', 'pixel-art', 'data-analysis', 'project-diagnosis', 'code-review', 'git-flow', 'windows-packaging', 'ffmpeg-video', 'audio-webaudio', 'sprites-anim', 'browser-test', 'docs', 'research', 'quality-tests', 'image-tools'].every(id => list.some(s => s.id === id)));
  const parsed = SK.parseSkillMd('---\nname: Teste\nversion: 2.0.0\n---\nCorpo aqui.');
  ok('parse: frontmatter e corpo separados', parsed.meta.name === 'Teste' && parsed.body === 'Corpo aqui.');
  const pack = SK.buildSkillContext(bundled, ['game-2d']);
  ok('contexto: skill ativa incluida nas instrucoes', pack.text.includes('Jogos 2D HTML5') && pack.text.includes('timestep'));
  ok('contexto: skill nao ativa excluida', !SK.buildSkillContext(bundled, []).text && !pack.text.includes('Revisao de Codigo'));
  // scripts reais
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-m4-'));
  fs.writeFileSync(path.join(tmp, 'dados.csv'), 'nome,pontos,vidas\na,10,3\nb,20,5\nc,30,4\n');
  const r1 = await SK.runSkillScript(bundled, 'data-analysis', 'csv-stats.js', ['dados.csv'], tmp);
  ok('script csv-stats: executa e calcula media correta', r1.ok && r1.out.includes('media=20.0000') && r1.out.includes('media=4.0000'));
  const r2 = await SK.runSkillScript(bundled, 'image-tools', 'gerar-textura.js', ['tex.png', '32', 'xadrez', '7'], tmp);
  const png = fs.readFileSync(path.join(tmp, 'tex.png'));
  ok('script gerar-textura: PNG valido gerado', r2.ok && png[0] === 137 && png[1] === 80 && png[2] === 78 && png[3] === 71 && png.length > 100);
  const r3 = await SK.runSkillScript(bundled, 'project-diagnosis', 'diagnosticar.js', [], tmp);
  ok('script diagnosticar: inventario do projeto', r3.ok && r3.out.includes('ficheiros:'));
  const r4 = await SK.runSkillScript(bundled, 'ffmpeg-video', 'verificar.js', [], tmp);
  ok('script verificar ffmpeg: responde disponibilidade sem falhar', r4.ok && /FFmpeg:/.test(r4.out));
  const bad = await SK.runSkillScript(bundled, '..%2fcore', 'x.js', [], tmp);
  const bad2 = await SK.runSkillScript(bundled, 'data-analysis', '../skills.js', [], tmp);
  ok('seguranca: IDs e scripts com travessia rejeitados', bad.ok === false && bad2.ok === false);
  // historico + instalar skill personalizada
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  SK.recordRun(db.raw, 'data-analysis', 'csv-stats.js', 1, true, 'media=20');
  ok('historico: execucao registada e listada', SK.listRuns(db.raw).length === 1 && SK.listRuns(db.raw)[0].skill_id === 'data-analysis');
  const myDir = path.join(tmp, 'myskill');
  const created = SK.installSkill(myDir, 'minha-skill', '---\nname: Minha\nversion: 0.1.0\n---\nInstrucoes personalizadas XYZ.');
  ok('instalar: skill personalizada criada e listada', !!created && SK.listSkills(myDir).length === 1 && SK.buildSkillContext(myDir, ['minha-skill']).text.includes('XYZ'));
  let dupErr = false; try { SK.installSkill(myDir, 'minha-skill', 'x'); } catch (e) { dupErr = true; }
  ok('instalar: duplicada rejeitada', dupErr);
  db.close();
  console.log('\nRESULTADO M4: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO M4', e); process.exit(2); });
