'use strict';
// Testes A7 (5.0): Extension Manager (criar, exportar, instalar ZIP,
// recusas), Skill Factory e saude de projetos de jogo.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(() => {
  const ext = require('../core/extensions'); const skills = require('../core/skills'); const gs = require('../core/gamestudio'); const zip = require('../core/zip');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-a7-'));
  const sdir = path.join(tmp, 'skills'); fs.mkdirSync(sdir, { recursive: true });
  const c = ext.createSkill(sdir, { name: 'Revisor Teste', description: 'revê coisas', category: 'testes', permissions: 'leitura', body: '# Revisor\n\nInstrucoes detalhadas da skill de teste.' });
  ok('Skill Factory cria e valida', c.id === 'revisor-teste' && c.validation.ok);
  let dup = false; try { ext.createSkill(sdir, { name: 'Revisor Teste' }); } catch (e) { dup = true; }
  ok('criar duplicada e recusado', dup);
  const ex = ext.exportSkill(sdir, 'revisor-teste', path.join(tmp, 'out'));
  ok('exportar gera ZIP com os ficheiros', ex.files >= 1 && fs.statSync(ex.path).size > 50);
  fs.rmSync(path.join(sdir, 'revisor-teste'), { recursive: true, force: true });
  const b64 = fs.readFileSync(ex.path).toString('base64');
  const inst = ext.installZip(sdir, b64);
  ok('instalar a partir do ZIP exportado funciona', inst.id === 'revisor-teste' && skills.listSkills(sdir).some(x => x.id === 'revisor-teste'));
  let dup2 = false; try { ext.installZip(sdir, b64); } catch (e) { dup2 = true; }
  ok('instalar duplicada e recusado', dup2);
  const badZip = zip.createZip([{ name: 'readme.txt', data: Buffer.from('ola') }]);
  let bad = false; try { ext.installZip(sdir, badZip.toString('base64')); } catch (e) { bad = /SKILL\.md/.test(e.message); }
  ok('ZIP sem SKILL.md e recusado com motivo', bad);
  ok('tamanho da skill calculado', ext.skillSize(path.join(sdir, 'revisor-teste')) > 50);
  const gdir = path.join(tmp, 'jogo'); fs.mkdirSync(path.join(gdir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(gdir, 'project.godot'), 'config_version=5');
  fs.writeFileSync(path.join(gdir, 'assets', 'hero.png'), Buffer.alloc(100));
  fs.writeFileSync(path.join(gdir, 'main.gd'), 'extends Node');
  const h = gs.gameHealth(gdir);
  ok('saude de jogo Godot deteta motor, assets e codigo', h.engine === 'Godot' && h.counts.imagens === 1 && h.counts.codigo === 1 && h.entryOk === true);
  const h2 = gs.gameHealth(path.join(tmp, 'vazio'));
  ok('saude de pasta vazia avisa motor desconhecido', h2.engine === 'desconhecido' && h2.warnings.length >= 1);
  const app = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  ok('UI: separador Extensoes, fabrica, papeis editaveis e Game Studio 4.0', html.includes('data-ht="extensoes"') && app.includes("hubTab === 'extensoes'") && app.includes('Skill Factory') && app.includes('data-role-edit') && html.includes('id="gm-health"'));
  console.log('\nRESULTADO A7: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})();
