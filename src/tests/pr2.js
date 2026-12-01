'use strict';
/* PR2 — PUBLIC READY secs. 12-14: Connection Doctor (agregacao pura),
   Update Center (versoes/releases) e leitura verificada de ficheiros
   de checkpoints (Agent Review Center). */
const fs = require('fs');
const os = require('os');
const path = require('path');
const D = require('../core/doctor');
const U = require('../core/updates');
const CP = require('../core/checkpoints');
let pass = 0, fail = 0;
function ok(name, cond) { if (cond) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name); } }
function eq(name, a, b) { ok(name + ' [' + a + ']', a === b); }

// Doctor: Windows tudo operacional.
const good = D.runChecks({ platform: 'win32', arch: 'x64', dataDir: 'C:\\d', dataWritable: true, dbExists: true, diskFreeBytes: 20 * 1073741824, bridgeDir: 'C:\\b', bridgeDirExists: true, bridgeAlive: true, bridgeVersion: 3, watcherAgeSec: 12, musegadgetMode: 'wsl' });
eq('doctor win veredito', good.verdict, 'Tudo operacional');
eq('doctor win fails', good.counts.fail, 0);
eq('doctor win watcher ok', good.checks.find(c => c.id === 'watcher').status, 'ok');
// Doctor: Linux experimental + ponte em baixo (modo nativo).
const lx = D.runChecks({ platform: 'linux', arch: 'x64', dataDir: '/d', dataWritable: true, dbExists: false, diskFreeBytes: 1073741824, bridgeDir: '/b', bridgeDirExists: false, bridgeAlive: false, musegadgetMode: 'native' });
eq('doctor linux plataforma warn', lx.checks.find(c => c.id === 'platform').status, 'warn');
ok('doctor linux ponte fix menciona musegadget', lx.checks.find(c => c.id === 'bridge').fix.includes('musegadget'));
eq('doctor linux veredito', lx.verdict, 'Funcional com avisos');
// Doctor: macOS ponte em baixo — fix honesto de nao validado.
const mac = D.runChecks({ platform: 'darwin', arch: 'arm64', dataWritable: true, dbExists: true, diskFreeBytes: 5 * 1073741824, bridgeDirExists: true, bridgeAlive: false, musegadgetMode: 'unknown' });
ok('doctor mac fix explorar', mac.checks.find(c => c.id === 'bridge').fix.includes('Modo Explorar'));
// Doctor: falhas reais (sem escrita + disco cheio).
const bad = D.runChecks({ platform: 'win32', dataWritable: false, dataDir: 'C:\\d', dbExists: true, diskFreeBytes: 100 * 1048576, bridgeDirExists: true, bridgeAlive: false, musegadgetMode: 'wsl' });
eq('doctor bad veredito', bad.verdict, 'Problemas por resolver');
eq('doctor bad disco fail', bad.checks.find(c => c.id === 'disk').status, 'fail');
ok('doctor bad ponte fix WSL2', bad.checks.find(c => c.id === 'bridge').fix.includes('WSL2'));

// Updates: comparacao de versoes.
eq('upd 6.2.0 > 6.1.0', U.compareVersions('6.2.0', '6.1.0'), 1);
eq('upd v6.1.0 == 6.1.0', U.compareVersions('v6.1.0', '6.1.0'), 0);
eq('upd release > prerelease', U.compareVersions('6.2.0', '6.2.0-prova1'), 1);
eq('upd invalida = null', U.compareVersions('abc', '6.1.0'), null);
ok('upd isNewer', U.isNewer('6.2.0', '6.1.0') && !U.isNewer('6.1.0', '6.2.0'));
// Updates: parse de release + escolha de asset por plataforma.
const rel = U.parseRelease({ tag_name: 'v6.2.0', name: 'Muse Studio V 6.2.0', html_url: 'https://example/r', body: 'notas', published_at: '2026-12-01', assets: [ { name: 'Muse-Studio-V-Windows-Setup.exe', size: 100, browser_download_url: 'https://example/win' }, { name: 'Muse-Studio-V-macOS-arm64.dmg', size: 90, browser_download_url: 'https://example/mac' }, { name: 'Muse-Studio-V-Linux-x86_64.AppImage', size: 80, browser_download_url: 'https://example/lin' }, { name: 'Muse-Studio-V-Linux-amd64.deb', size: 70, browser_download_url: 'https://example/deb' } ] });
eq('upd parse versao', rel.version, '6.2.0');
eq('upd asset win', U.pickAssets(rel.assets, 'win32', 'x64')[0].name, 'Muse-Studio-V-Windows-Setup.exe');
eq('upd asset mac arm64', U.pickAssets(rel.assets, 'darwin', 'arm64')[0].name, 'Muse-Studio-V-macOS-arm64.dmg');
eq('upd asset mac x64 vazio', U.pickAssets(rel.assets, 'darwin', 'x64').length, 0);
eq('upd assets linux', U.pickAssets(rel.assets, 'linux', 'x64').length, 2);
eq('upd parse invalido', U.parseRelease({}), null);

// Checkpoints: readFile verificado por hash.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pr2-'));
const base = path.join(tmp, 'data'); const root = path.join(tmp, 'proj');
fs.mkdirSync(base, { recursive: true }); fs.mkdirSync(root, { recursive: true });
fs.writeFileSync(path.join(root, 'a.txt'), 'conteudo original');
fs.writeFileSync(path.join(root, 'b.js'), 'let x = 1;');
const cp = CP.create(base, 7, root, 'teste pr2');
eq('cp readFile a.txt', CP.readFile(base, 7, cp.id, 'a.txt'), 'conteudo original');
fs.writeFileSync(path.join(root, 'a.txt'), 'alterado depois');
eq('cp readFile imune a alteracao', CP.readFile(base, 7, cp.id, 'a.txt'), 'conteudo original');
let threw = false; try { CP.readFile(base, 7, cp.id, 'nao-existe.txt'); } catch (e) { threw = true; }
ok('cp readFile inexistente lanca', threw);
const df = CP.diff(base, 7, root, cp.id);
eq('cp diff changed', df.changed.join(','), 'a.txt');
fs.rmSync(tmp, { recursive: true, force: true });
console.log('RESULTADO PR2: ' + pass + ' PASS, ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
