'use strict';
/* FOUNDATION ADV1 — Auditoria adversarial (ciclo 1): tentativas reais de fuga
   de raiz, zip-slip, XSS no Markdown, bypass do scanner de segredos,
   manifesto de checkpoint adulterado e perfis Guardian hostis. */
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.join(__dirname, '..');
const files = require(path.join(R, 'core', 'files.js'));
const zip = require(path.join(R, 'core', 'zip.js'));
const ext = require(path.join(R, 'core', 'extensions.js'));
const md = require(path.join(R, 'core', 'markdown.js'));
const scan = require(path.join(R, 'core', 'secretscan.js'));
const cp = require(path.join(R, 'core', 'checkpoints.js'));
const perm = require(path.join(R, 'core', 'permissions.js'));
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
function throws(fn) { try { fn(); return false; } catch (e) { return true; } }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'adv1-'));
const root = path.join(tmp, 'proj'); fs.mkdirSync(path.join(root, 'src'), { recursive: true });
fs.writeFileSync(path.join(root, 'src', 'b.js'), 'const b = 1;');
// --- files.resolveInside: bateria de fugas ---
ok('resolveInside: .. recusado', throws(() => files.resolveInside(root, '..')));
ok('resolveInside: a/../../fora recusado', throws(() => files.resolveInside(root, 'a/../../fora')));
ok('resolveInside: caminho absoluto de fora recusado', throws(() => files.resolveInside(root, path.join(os.tmpdir(), 'adv-fora.txt'))));
ok('resolveInside: byte nulo recusado', throws(() => files.resolveInside(root, 'a\0b.txt')));
ok('resolveInside: caminho legitimo resolvido dentro', files.resolveInside(root, 'src/b.js') === path.join(root, 'src', 'b.js'));
let linkOk = false;
try { const fora = path.join(tmp, 'fora'); fs.mkdirSync(fora); fs.writeFileSync(path.join(fora, 'segredo.txt'), 'x'); fs.symlinkSync(fora, path.join(root, 'link'), 'dir'); linkOk = true; } catch (e) {}
if (linkOk) {
  ok('resolveInside: fuga por symlink recusada', throws(() => files.resolveInside(root, 'link/segredo.txt')));
  ok('writeFile: escrita por symlink recusada', throws(() => files.writeFile(root, 'link/novo.txt', 'x')));
} else { console.log('SKIP symlink (sem privilegio nesta plataforma)'); }
// --- extensions.installZip: zip-slip ---
const skillsDir = path.join(tmp, 'skills'); fs.mkdirSync(skillsDir, { recursive: true });
const skillMd = '---\nname: advtest\ndescription: teste adversarial\n---\n# adv\n';
const evilZip = zip.createZip([
  { name: 'SKILL.md', data: skillMd },
  { name: '../evil-adv.txt', data: 'pwn' },
  { name: 'sub/../../evil2-adv.txt', data: 'pwn' },
  { name: '/tmp/adv-abs-evil.txt', data: 'pwn' }
]);
let installErr = null;
try { ext.installZip(skillsDir, evilZip.toString('base64')); } catch (e) { installErr = e; }
ok('installZip: instala a skill legitima', fs.existsSync(path.join(skillsDir, 'advtest', 'SKILL.md')));
ok('installZip: ../ nao escapa da pasta da skill', !fs.existsSync(path.join(tmp, 'evil-adv.txt')) && !fs.existsSync(path.join(skillsDir, 'evil-adv.txt')));
ok('installZip: sub/../../ nao escapa', !fs.existsSync(path.join(tmp, 'evil2-adv.txt')) && !fs.existsSync(path.join(skillsDir, 'evil2-adv.txt')));
ok('installZip: caminho absoluto nao e criado fora', !fs.existsSync('/tmp/adv-abs-evil.txt'));
ok('installZip: duplicado recusado (sem sobrescrever)', throws(() => ext.installZip(skillsDir, evilZip.toString('base64'))));
// --- markdown: XSS ---
ok('md: <script> escapado', !md.renderMarkdown('<script>alert(1)</script>').includes('<script'));
ok('md: <img onerror> escapado (tag inerte, sem elemento criado)', (() => { const o = md.renderMarkdown('<img src=x onerror=alert(1)>'); return !o.includes('<img') && o.includes('&lt;img'); })());
ok('md: link javascript: nao vira ancora', !md.renderMarkdown('[clica](javascript:alert(1))').includes('href="javascript:'));
ok('md: aspa na URL nao quebra o atributo href', (() => { const o = md.renderMarkdown('[a](https://ex.com/"x="y)'); return !/href="[^"]*"\s*on\w+=/.test(o) && o.includes('&quot;'); })());
ok('md: legitimo continua a renderizar', (() => { const o = md.renderMarkdown('# Titulo\n\n**negrito** e [site](https://exemplo.com)'); return o.includes('<h1>Titulo</h1>') && o.includes('<strong>negrito</strong>') && o.includes('<a href="https://exemplo.com"'); })());
// --- secretscan: deteccao e mascara ---
const TOK = 'mgst_' + 'A'.repeat(30);
ok('scan: token mgst_ detetado', scan.scanText('const t = "' + TOK + '";').length >= 1);
ok('scan: finding nunca expoe o segredo completo', !JSON.stringify(scan.scanText('const t = "' + TOK + '";')).includes(TOK));
ok('scan: referencia a env nao e falso positivo', scan.scanText('const t = process.env.MGST_TOKEN;').length === 0);
// --- checkpoints: manifesto com rel absoluto ---
const base = path.join(tmp, 'data'); const PID = 9;
fs.writeFileSync(path.join(root, 'a.txt'), 'alpha');
const m1 = cp.create(base, PID, root, 'adv');
const manPath = path.join(base, 'checkpoints', String(PID), m1.id, 'manifest.json');
const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
const absTarget = path.join(tmp, 'adv-escape-abs.txt');
man.files[0].rel = absTarget;
fs.writeFileSync(manPath, JSON.stringify(man));
ok('checkpoints: restore com rel absoluto no manifesto recusado', throws(() => cp.restore(base, PID, root, m1.id)));
ok('checkpoints: nada escrito no caminho absoluto', !fs.existsSync(absTarget));
ok('checkpoints: ficheiro original intacto apos restore recusado', fs.readFileSync(path.join(root, 'a.txt'), 'utf8') === 'alpha');
// --- permissions: perfis hostis ---
ok('guardian: perfil desconhecido cai para workspace', JSON.stringify(perm.resolveCaps('inexistente', {})) === JSON.stringify(perm.resolveCaps('workspace', {})));
ok('guardian: custom nao pode desligar read', perm.resolveCaps('custom', { read: false, write: true }).read === true);
const guard = perm.createGuard({ getProfile: () => 'readonly', getCustom: () => ({}), audit: { record: () => {} } });
let deniedCode = ''; try { guard.check('write', 'teste', 'x'); } catch (e) { deniedCode = e.code || ''; }
ok('guardian: readonly nega write com GUARDIAN_DENIED', deniedCode === 'GUARDIAN_DENIED');
console.log('RESULTADO ADV1: ' + pass + ' PASS, ' + fail + ' FAIL' + (fails.length ? ' — ' + fails.join(' | ') : ''));
process.exit(fail ? 1 : 0);
