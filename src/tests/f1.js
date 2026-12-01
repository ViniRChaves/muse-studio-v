'use strict';
/* FOUNDATION F1 — Guardian 2.0: resolveInside (fugas), perfis de permissao, auditoria */
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.join(__dirname, '..');
const files = require(path.join(R, 'core', 'files.js'));
const { createGuard, resolveCaps } = require(path.join(R, 'core', 'permissions.js'));
const { createAuditLog } = require(path.join(R, 'core', 'auditlog.js'));
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
function throws(fn) { try { fn(); return false; } catch (e) { return true; } }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'f1-'));
const root = path.join(tmp, 'proj'); fs.mkdirSync(path.join(root, 'sub'), { recursive: true });
const outside = path.join(tmp, 'outside'); fs.mkdirSync(outside); fs.writeFileSync(path.join(outside, 'segredo.txt'), 'x');
// resolveInside — caminhos legitimos e fugas logicas
ok('resolveInside: caminho legitimo aninhado', files.resolveInside(root, 'sub/a.txt') === path.join(root, 'sub', 'a.txt'));
ok('resolveInside: .. escapa e e rejeitado', throws(() => files.resolveInside(root, '../outside/segredo.txt')));
ok('resolveInside: sub/../.. rejeitado', throws(() => files.resolveInside(root, 'sub/../../outside/segredo.txt')));
ok('resolveInside: absoluto fora rejeitado', throws(() => files.resolveInside(root, outside)));
ok('resolveInside: byte nulo rejeitado', throws(() => files.resolveInside(root, 'a\u0000b')));
// resolveInside — fuga por symlink (dir e ficheiro)
fs.symlinkSync(outside, path.join(root, 'linkdir'), 'dir');
fs.symlinkSync(path.join(outside, 'segredo.txt'), path.join(root, 'linkfile'));
ok('resolveInside: symlink de diretorio para fora rejeitado', throws(() => files.resolveInside(root, 'linkdir/segredo.txt')));
ok('resolveInside: symlink de ficheiro para fora rejeitado', throws(() => files.resolveInside(root, 'linkfile')));
fs.symlinkSync(path.join(root, 'sub'), path.join(root, 'atalho-interno'), 'dir');
ok('resolveInside: symlink interno permitido', files.resolveInside(root, 'atalho-interno/a.txt') === path.join(root, 'atalho-interno', 'a.txt'));
// Perfis de permissao
const mk = (profile, custom) => createGuard({ getProfile: () => profile, getCustom: () => custom || {} });
ok('perfil readonly: le mas nao escreve/apaga/executa', mk('readonly').allows('read') && !mk('readonly').allows('write') && !mk('readonly').allows('delete') && !mk('readonly').allows('exec'));
ok('perfil workspace: sem outsideRoot, com escrita e exec', !mk('workspace').allows('outsideRoot') && mk('workspace').allows('write') && mk('workspace').allows('exec') && mk('workspace').allows('externalRead'));
ok('perfil developer: outsideRoot permitido', mk('developer').allows('outsideRoot'));
ok('perfil custom: respeita toggles e forca leitura', (() => { const g = mk('custom', { write: true }); return g.allows('write') && !g.allows('delete') && g.allows('read'); })());
ok('perfil desconhecido cai para workspace', resolveCaps('inexistente').write === true && resolveCaps('inexistente').outsideRoot === false);
// check(): negacao com codigo e auditoria
const logFile = path.join(tmp, 'audit.jsonl');
const audit = createAuditLog(logFile);
const guard = createGuard({ getProfile: () => 'readonly', audit });
let code = null; try { guard.check('delete', 'file-trash', 'sub/a.txt'); } catch (e) { code = e.code; }
ok('check: negacao lanca GUARDIAN_DENIED', code === 'GUARDIAN_DENIED');
guard.check('read', 'file-read', 'sub/a.txt');
const entries = audit.recent(10);
ok('auditoria: negacao registada, leitura nao', entries.length === 1 && entries[0].decision === 'deny' && entries[0].cap === 'delete');
const guard2 = createGuard({ getProfile: () => 'workspace', audit });
guard2.check('exec', 'term', 'npm test');
const e2 = audit.recent(10);
ok('auditoria: exec permitido tambem registado', e2.length === 2 && e2[1].decision === 'allow' && e2[1].cap === 'exec');
ok('auditoria: sem conteudo sensivel nos registos', !JSON.stringify(e2).includes('segredo') || e2.every(x => !('content' in x)));
// Rotacao do log a 1 MB
const big = path.join(tmp, 'big.jsonl'); fs.writeFileSync(big, 'x'.repeat(1100000));
const auditBig = createAuditLog(big); auditBig.record({ cap: 'delete', decision: 'deny' });
ok('auditoria: rotacao a 1 MB cria .1', fs.existsSync(big + '.1') && fs.statSync(big).size < 1100000);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('\nRESULTADO F1: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
