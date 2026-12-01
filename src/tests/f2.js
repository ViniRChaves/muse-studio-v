'use strict';
/* FOUNDATION F2 — Time Machine 2.0: dedup, integridade, restauro encenado, seletivo, diff, retencao, legado v1 */
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.join(__dirname, '..');
const cp = require(path.join(R, 'core', 'checkpoints.js'));
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
function throws(fn) { try { fn(); return false; } catch (e) { return true; } }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'f2-'));
const base = path.join(tmp, 'data'); const root = path.join(tmp, 'proj');
fs.mkdirSync(path.join(root, 'src'), { recursive: true });
fs.writeFileSync(path.join(root, 'a.txt'), 'alpha');
fs.writeFileSync(path.join(root, 'src', 'b.js'), 'const b = 1;');
fs.writeFileSync(path.join(root, '.env'), 'SEGREDO=1');
fs.writeFileSync(path.join(root, 'key.pem'), '-----BEGIN-----');
const PID = 7;
const blobCount = () => { const bd = path.join(base, 'checkpoints', String(PID), 'blobs'); let n = 0; if (fs.existsSync(bd)) for (const s of fs.readdirSync(bd)) n += fs.readdirSync(path.join(bd, s)).length; return n; };
// create v2 + exclusao de credenciais
const m1 = cp.create(base, PID, root, 'primeiro');
ok('create v2: formato 2 com hashes', m1.format === 2 && m1.files.every(f => /^[0-9a-f]{64}$/.test(f.sha256)));
ok('create v2: .env e .pem excluidos por politica', !m1.files.some(f => f.rel.includes('.env') || f.rel.includes('key.pem')) && m1.skipped.some(s => /seguranca/.test(s.reason)));
ok('create v2: blobs criados (2 ficheiros)', blobCount() === 2);
// dedup: alterar 1 ficheiro e criar outro checkpoint
fs.writeFileSync(path.join(root, 'a.txt'), 'alpha-2');
const m2 = cp.create(base, PID, root, 'segundo');
ok('dedup: so o ficheiro alterado gera blob novo', blobCount() === 3 && m2.stats.bytesStored < m2.stats.bytesLogical);
// verify + corrupcao
ok('verify: integro', cp.verify(base, PID, m2.id).ok === true);
const blobA = path.join(base, 'checkpoints', String(PID), 'blobs', m2.files.find(f => f.rel === 'a.txt').sha256.slice(0, 2), m2.files.find(f => f.rel === 'a.txt').sha256);
fs.writeFileSync(blobA, 'corrompido');
const vBad = cp.verify(base, PID, m2.id);
ok('verify: corrupcao detetada', vBad.ok === false && vBad.corrupt.includes('a.txt'));
ok('restore: recusado com blob corrompido', throws(() => cp.restore(base, PID, root, m2.id)));
// restauro completo do m1 (intacto)
fs.writeFileSync(path.join(root, 'src', 'b.js'), 'const b = 999;');
fs.writeFileSync(path.join(root, 'novo.txt'), 'novo');
const before = cp.list(base, PID).length;
const rr = cp.restore(base, PID, root, m1.id);
ok('restore: conteudo reposto', fs.readFileSync(path.join(root, 'a.txt'), 'utf8') === 'alpha' && fs.readFileSync(path.join(root, 'src', 'b.js'), 'utf8') === 'const b = 1;');
ok('restore: ficheiro novo removido (espelho)', !fs.existsSync(path.join(root, 'novo.txt')));
ok('restore: checkpoint de seguranca criado', !!rr.safetyCheckpoint && cp.list(base, PID).length === before + 1);
ok('restore: jornal com start+done', (() => { const log = cp.restoreLog(base, PID); return log.some(e => e.event === 'start') && log.some(e => e.event === 'done'); })());
// diff + restauro seletivo
fs.writeFileSync(path.join(root, 'a.txt'), 'mudado');
fs.writeFileSync(path.join(root, 'c.txt'), 'cee');
const d = cp.diff(base, PID, root, m1.id);
ok('diff: added/changed corretos', d.added.includes('c.txt') && d.changed.includes('a.txt') && d.removed.length === 0);
cp.restoreFile(base, PID, root, m1.id, 'a.txt');
ok('restoreFile: so o ficheiro escolhido reverte', fs.readFileSync(path.join(root, 'a.txt'), 'utf8') === 'alpha' && fs.existsSync(path.join(root, 'c.txt')));
// legado v1: manifesto sem formato + pasta files/
const v1id = '2025-01-01T00-00-00-000Z';
const v1dir = path.join(base, 'checkpoints', String(PID), v1id, 'files');
fs.mkdirSync(v1dir, { recursive: true });
fs.writeFileSync(path.join(v1dir, 'legado.txt'), 'sou velho');
fs.writeFileSync(path.join(base, 'checkpoints', String(PID), v1id, 'manifest.json'), JSON.stringify({ id: v1id, label: 'v1', createdAt: '2025-01-01T00:00:00.000Z', root, files: [{ rel: 'legado.txt', size: 9 }] }));
ok('legado v1: aparece na lista e verify marca legacy', cp.list(base, PID).some(m => m.id === v1id) && cp.verify(base, PID, v1id).legacy === true);
const rv1 = cp.restore(base, PID, root, v1id);
ok('legado v1: restauro funciona', rv1.format === 1 && fs.readFileSync(path.join(root, 'legado.txt'), 'utf8') === 'sou velho');
// retencao + GC
for (let i = 0; i < 4; i++) { fs.writeFileSync(path.join(root, 'a.txt'), 'versao-' + i); cp.create(base, PID, root, 'ret ' + i); }
const pr = cp.prune(base, PID, { keepLast: 2 });
ok('prune: mantem os 2 mais recentes', cp.list(base, PID).length === 2 && pr.removedCheckpoints.length >= 3);
ok('prune: GC remove blobs orfaos', pr.gc.removed >= 1);
// seguranca: ID invalido
ok('safeCpId: traversal rejeitado', throws(() => cp.restore(base, PID, root, '../etc')));
fs.rmSync(tmp, { recursive: true, force: true });
console.log('\nRESULTADO F2: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
