'use strict';
// Testes N1 (Guardian 2.0): restore de checkpoints endurecido, taskId da ponte
// sanitizado, symlinks de fuga bloqueados, pragmas SQLite.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-n1-'));
  const proj = path.join(tmp, 'proj'); fs.mkdirSync(proj, { recursive: true });
  fs.writeFileSync(path.join(proj, 'a.txt'), 'versao 1');
  const CP = require('../core/checkpoints');
  const base = path.join(tmp, 'data');
  const cp = CP.create(base, 7, proj, 'teste');
  ok('checkpoint criado com id seguro', /^[0-9A-Za-z-]+$/.test(cp.id));
  fs.writeFileSync(path.join(proj, 'a.txt'), 'versao 2 alterada');
  const r = CP.restore(base, 7, proj, cp.id);
  ok('restore legitimo funciona', r.files === 1 && fs.readFileSync(path.join(proj, 'a.txt'), 'utf8') === 'versao 1');
  let trav = false; try { CP.restore(base, 7, proj, '../../etc'); } catch (e) { trav = /invalido/.test(e.message); }
  ok('restore: cpId com traversal rejeitado', trav);
  // manifesto adulterado com rel para fora do projeto
  const cpDirPath = path.join(base, 'checkpoints', '7', cp.id);
  const man = JSON.parse(fs.readFileSync(path.join(cpDirPath, 'manifest.json'), 'utf8'));
  man.files.push({ rel: '../fora.txt', size: 1 });
  fs.mkdirSync(path.join(cpDirPath, 'files'), { recursive: true });
  fs.writeFileSync(path.join(cpDirPath, 'files', 'x.txt'), 'x');
  fs.writeFileSync(path.join(cpDirPath, 'manifest.json'), JSON.stringify(man));
  let blocked = false; try { CP.restore(base, 7, proj, cp.id); } catch (e) { blocked = /fora da pasta/.test(e.message); }
  ok('restore: manifesto adulterado com caminho externo bloqueado', blocked && !fs.existsSync(path.join(tmp, 'fora.txt')));
  // ponte: taskId sanitizado
  const { createBridgeClient } = require('../core/bridge');
  const b = createBridgeClient(path.join(tmp, 'bridge'));
  let bid = false; try { b.getReply('../../segredo'); } catch (e) { bid = /invalido/.test(e.message); }
  ok('ponte: getReply com traversal rejeitado', bid);
  ok('ponte: getReply legitimo devolve null quando nao existe', b.getReply('task-abc-123') === null);
  // symlink de fuga nas ficheiros
  const files = require('../core/files');
  const outside = path.join(tmp, 'fora'); fs.mkdirSync(outside); fs.writeFileSync(path.join(outside, 'segredo.txt'), 'segredo');
  let symOk = true; try { fs.symlinkSync(outside, path.join(proj, 'atalho'), 'dir'); } catch (e) { symOk = false; }
  if (symOk) { let esc = false; try { files.readFile(proj, 'atalho/segredo.txt'); } catch (e) { esc = /fora da pasta/.test(e.message); } ok('ficheiros: leitura via symlink para fora bloqueada', esc); let escW = false; try { files.writeFile(proj, 'atalho/novo.txt', 'x'); } catch (e) { escW = /fora da pasta/.test(e.message); } ok('ficheiros: escrita via symlink para fora bloqueada', escW); }
  else ok('ficheiros: symlink indisponivel neste ambiente (teste ignorado)', true);
  // pragmas
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  ok('sqlite: WAL ativo', db.raw.pragma('journal_mode', { simple: true }) === 'wal');
  ok('sqlite: busy_timeout configurado', Number(db.raw.pragma('busy_timeout', { simple: true })) === 5000);
  db.close();
  console.log('\nRESULTADO N1: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO N1', e); process.exit(2); });
