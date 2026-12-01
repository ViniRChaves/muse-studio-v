'use strict';
/* FOUNDATION ADV2 — Auditoria adversarial (ciclo 2): exportador (symlinks,
   segredos, exclusoes), cliente da ponte (dedup, cancelamento, traversal de
   ids, limite da fila) e registo de auditoria (rotacao, linhas corrompidas). */
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.join(__dirname, '..');
const exporter = require(path.join(R, 'core', 'exporter.js'));
const bridge = require(path.join(R, 'core', 'bridge.js'));
const audit = require(path.join(R, 'core', 'auditlog.js'));
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
function throws(fn) { try { fn(); return false; } catch (e) { return true; } }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'adv2-'));
// --- exporter ---
const proj = path.join(tmp, 'proj'); fs.mkdirSync(proj, { recursive: true });
fs.writeFileSync(path.join(proj, 'app.js'), 'console.log(1);');
fs.writeFileSync(path.join(proj, '.env'), 'TOKEN=abc');
const TOK = 'ghp_' + 'B'.repeat(36);
fs.writeFileSync(path.join(proj, 'config.js'), 'const k = "' + TOK + '";');
const foraFile = path.join(tmp, 'fora.txt'); fs.writeFileSync(foraFile, 'segredo de fora');
let linkOk = false;
try { fs.symlinkSync(foraFile, path.join(proj, 'atalho.txt')); linkOk = true; } catch (e) {}
const col = exporter.collect(proj, 'completo');
const incRels = (col.included || col.entries || []).map(x => x.rel || x);
ok('exporter: ficheiro normal incluido', incRels.includes('app.js'));
ok('exporter: .env excluido como segredo', (col.excluded || []).some(x => x.rel === '.env'));
if (linkOk) ok('exporter: symlink para fora nao e incluido', !incRels.includes('atalho.txt'));
else console.log('SKIP symlink exporter');
ok('exporter: aviso de segredo presente', (col.warnings || []).length >= 1);
ok('exporter: aviso nunca expoe o token completo', !JSON.stringify(col).includes(TOK));
// --- bridge client ---
const bdir = path.join(tmp, 'bridge'); fs.mkdirSync(bdir, { recursive: true });
const cli = bridge.createBridgeClient(bdir);
const t1 = cli.sendTask({ projectKey: 'p1', prompt: 'ola', context: 'ctx', timeoutSec: 60 });
const t2 = cli.sendTask({ projectKey: 'p1', prompt: 'ola', context: 'ctx', timeoutSec: 60 });
ok('bridge: dedup por identidade devolve a mesma tarefa', t2.deduplicated === true && t2.id === t1.id);
ok('bridge: inbox tem 1 ficheiro apos dedup', fs.readdirSync(path.join(bdir, 'inbox')).filter(f => f.endsWith('.json')).length === 1);
const t3 = cli.sendTask({ projectKey: 'p1', prompt: 'outro prompt', context: 'ctx', timeoutSec: 60 });
ok('bridge: prompt diferente cria tarefa nova', t3.id !== t1.id && !t3.deduplicated);
const c1 = cli.cancelTask(t1.id);
ok('bridge: cancelar queued = requested/queued + ficheiro', c1.requested === true && c1.phase === 'queued' && fs.existsSync(path.join(bdir, 'cancel', t1.id + '.json')));
const c2 = cli.cancelTask('task-inexistente-xyz');
ok('bridge: cancelar desconhecido = nao requested/unknown', c2.requested === false && c2.phase === 'unknown');
ok('bridge: id com traversal recusado (cancel)', throws(() => cli.cancelTask('../evil')));
ok('bridge: id com traversal recusado (getReply)', throws(() => cli.getReply('../../etc/passwd')));
const bdir2 = path.join(tmp, 'bridge2'); fs.mkdirSync(bdir2, { recursive: true });
const cli2 = bridge.createBridgeClient(bdir2);
for (let i = 0; i < 50; i++) cli2.sendTask({ projectKey: 'p', prompt: 'prompt-' + i, context: '', timeoutSec: 30 });
ok('bridge: fila cheia (50) recusa a 51a', throws(() => cli2.sendTask({ projectKey: 'p', prompt: 'extra', context: '', timeoutSec: 30 })));
const st = cli.stats();
ok('bridge: stats responde com estrutura', typeof st.total === 'number' && typeof st.byState === 'object' && st.bridge.alive === false);
// --- auditlog ---
const af = path.join(tmp, 'audit', 'a.jsonl');
const log = audit.createAuditLog(af);
log.record({ profile: 'readonly', cap: 'write', op: 'studio:write', target: 'x.txt', decision: 'deny' });
fs.appendFileSync(af, 'linha-corrompida\n');
log.record({ profile: 'workspace', cap: 'read', op: 'studio:read', target: 'y.txt', decision: 'allow' });
const rec = log.recent(10);
ok('audit: recent ignora linha corrompida e le as validas', rec.length === 2 && rec[0].decision === 'deny');
fs.writeFileSync(af, 'x'.repeat(1048576));
log.record({ profile: 'workspace', cap: 'read', op: 'pos-rotacao', target: '', decision: 'allow' });
ok('audit: rotacao a 1 MB cria .1 e recomeca', fs.existsSync(af + '.1') && fs.statSync(af).size < 1048576);
console.log('RESULTADO ADV2: ' + pass + ' PASS, ' + fail + ' FAIL' + (fails.length ? ' — ' + fails.join(' | ') : ''));
process.exit(fail ? 1 : 0);
