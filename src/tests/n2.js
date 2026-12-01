'use strict';
// Testes N2 (4.1): 9 modos distintos com comportamento real, analise de
// projeto, parse de planos da Muse e Autopilot 2.0 adaptativo.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const M = require('../core/modes');
  const ids = Object.keys(M.MODES);
  ok('modos: 9 modos presentes', ids.length === 9 && ['chat','code','plan','build','deep','game','creative','research','audit'].every(i => ids.includes(i)));
  ok('modos: instrucoes todas distintas', new Set(ids.map(i => M.MODES[i].instructions)).size === 9);
  ok('modos: plan/audit/research proibem escrita', M.MODES.plan.noWrite && M.MODES.audit.noWrite && M.MODES.research.noWrite && /NAO alteres/.test(M.MODES.plan.instructions));
  ok('modos: build exige testes e deep exige revisao', /testes/.test(M.MODES.build.instructions) && /revisao independente/.test(M.MODES.deep.instructions));
  const C = require('../core/context');
  ok('contexto: aliases legados funcionam (plano/dev/revisao)', C.MODES.plano === C.MODES.plan && C.MODES.dev === C.MODES.code && C.MODES.revisao === C.MODES.audit);
  // analise de projeto
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-n2-'));
  const proj = path.join(tmp, 'proj'); fs.mkdirSync(path.join(proj, 'src'), { recursive: true });
  fs.writeFileSync(path.join(proj, 'package.json'), JSON.stringify({ dependencies: { react: '1.0' }, scripts: { test: 'node t.js' } }));
  fs.writeFileSync(path.join(proj, 'src', 'main.js'), 'x'); fs.writeFileSync(path.join(proj, 'index.html'), '<html>'); fs.writeFileSync(path.join(proj, 'README.md'), '# x');
  const I = require('../core/intelligence');
  const a = I.analyzeProject(proj);
  ok('analise: ficheiros, frameworks, entradas e testes detetados', a.totalFiles === 4 && a.frameworks.includes('react') && a.entryFiles.includes('index.html') && a.testCommands.some(t => t.id === 'npm-test') && a.hasReadme);
  // parse de planos
  const planJson = 'Aqui esta:\n```json\n{"steps":[{"title":"Base","role":"architect","body":"criar estrutura","accept":"pasta criada","files":["src/"]},{"title":"Logica","role":"developer","body":"implementar","accept":"testes passam","files":["src/main.js"]}]}\n```';
  const steps = I.parsePlan(planJson, 8);
  ok('parsePlan: JSON da Muse interpretado com papeis e criterios', steps.length === 2 && steps[0].role === 'architect' && steps[1].accept === 'testes passam');
  ok('parsePlan: texto sem estrutura devolve null (sem inventar)', I.parsePlan('ola, vou pensar nisso', 8) === null);
  const stepsLines = I.parsePlan('Plano:\n1. Primeiro passo\n2. Segundo passo\n3. Terceiro', 8);
  ok('parsePlan: lista numerada como recurso', stepsLines.length === 3);
  // autopilot adaptativo
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  const p = db.addProject('proj', proj);
  const T = require('../core/teams');
  const ap = I.createAdaptivePlan(db.raw, T, p, 'Criar um jogo da cobra', { level: 'profundo' });
  const prog0 = T.planProgress(db.raw, ap.runId);
  ok('autopilot2: comeca so com a tarefa de planeamento', prog0.total === 1 && prog0.tasks[0].kind === 'planeamento' && prog0.tasks[0].role === 'architect');
  const ex = I.expandPlan(db.raw, T, p, ap.runId, planJson);
  const prog1 = T.planProgress(db.raw, ap.runId);
  ok('autopilot2: expansao cria etapas em cadeia a partir do plano da Muse', ex.source === 'claude-plan' && prog1.total === 4 && prog1.tasks[2].depends_on === prog1.tasks[1].id);
  ok('autopilot2: nivel profundo acrescenta revisao independente', prog1.tasks[3].kind === 'revisao');
  ok('autopilot2: criterios de aceitacao guardados nas etapas', prog1.tasks[1].accept === 'pasta criada' && prog1.tasks[2].accept === 'testes passam');
  const hr = I.handleReviewResult(db.raw, T, p, ap.runId, prog1.tasks[3], 'Problemas: testes falham.\nREPROVADO');
  const prog2 = T.planProgress(db.raw, ap.runId);
  ok('autopilot2: revisao reprovada cria correcao + re-revisao', hr.action === 'correcao-criada' && prog2.tasks.some(t => t.kind === 'correcao'));
  const hr2 = I.handleReviewResult(db.raw, T, p, ap.runId, prog1.tasks[3], 'Tudo certo.\nAPROVADO');
  ok('autopilot2: revisao aprovada nao cria correcoes', hr2.action === 'aprovado');
  const ap2 = I.createAdaptivePlan(db.raw, T, p, 'Outra coisa', { level: 'rapido' });
  const ex2 = I.expandPlan(db.raw, T, p, ap2.runId, 'sem json nenhum');
  ok('autopilot2: sem plano estruturado usa modelo-reserva declarado', ex2.source === 'modelo-reserva');
  ok('niveis: rapido tem menos etapas maximas que maximo', I.LEVELS.rapido.maxSteps < I.LEVELS.maximo.maxSteps && I.LEVELS.maximo.review === true);
  db.close();
  console.log('\nRESULTADO N2: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO N2', e); process.exit(2); });
