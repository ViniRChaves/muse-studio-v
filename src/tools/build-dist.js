'use strict';
// Build reproduzivel do MUSE STUDIO 4.0 NEXUS (M8): monta a pasta da aplicacao
// (runtime Electron da instalacao v3 auditada + app NEXUS + node_modules Windows
// com better-sqlite3 para a ABI do Electron + Monaco vendored) numa unica
// execucao, sem passos manuais. Uso: node tools/build-dist.js [pastaSaida]
const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const SRC = path.join(__dirname, '..');
const V3_INSTALLED = process.env.NEXUS_ELECTRON_RUNTIME || path.join(process.env.HOME, 'backups', 'muse-studio-v3.0-20261130', 'installed');
const V3_APP3 = path.join(process.env.HOME, 'muse-studio-build', 'app3');
const OUT = process.argv[2] || path.join(SRC, '..', 'dist', 'Muse Studio Nexus');
function cp(src, dst) { fs.cpSync(src, dst, { recursive: true }); }
function sha(p) { return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); }
if (!fs.existsSync(path.join(V3_INSTALLED, 'Muse Studio.exe'))) throw new Error('Runtime v3 nao encontrado em ' + V3_INSTALLED);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'resources', 'app'), { recursive: true });
// 1) runtime Electron (exceto instalador antigo e resources)
for (const name of fs.readdirSync(V3_INSTALLED)) { if (name === 'resources' || /^Instalar/.test(name)) continue; cp(path.join(V3_INSTALLED, name), path.join(OUT, name)); }
// 2) aplicacao NEXUS
const APP = path.join(OUT, 'resources', 'app');
for (const f of ['main.js', 'preload.js', 'package.json']) cp(path.join(SRC, f), path.join(APP, f));
for (const d of ['core', 'skills', 'assets', 'tests']) cp(path.join(SRC, d), path.join(APP, d));
cp(path.join(SRC, 'renderer'), path.join(APP, 'renderer'));
const VENDOR_SRC = fs.existsSync(path.join(SRC, 'renderer', 'vendor')) ? path.join(SRC, 'renderer', 'vendor') : path.join(V3_APP3, 'renderer', 'vendor');
cp(VENDOR_SRC, path.join(APP, 'renderer', 'vendor')); // Monaco 0.45 vendored (MIT)
cp(path.join(V3_INSTALLED, 'resources', 'app', 'node_modules'), path.join(APP, 'node_modules'));
cp(path.join(SRC, 'assets', 'nexus.ico'), path.join(OUT, 'nexus.ico'));
for (const lf of fs.readdirSync(path.join(OUT, 'locales'))) { if (!['en-US.pak', 'pt-BR.pak'].includes(lf)) fs.rmSync(path.join(OUT, 'locales', lf), { force: true }); }
fs.writeFileSync(path.join(OUT, 'LEIA-ME.txt'), 'Muse Studio V — Develop without limits.\r\nExecuta "Muse Studio V.exe". Os teus dados (projetos, sessoes, definicoes) sao os mesmos desde a v3: %APPDATA%\\muse-studio.\r\nSem assinatura digital: o Windows SmartScreen pode avisar na primeira execucao (Mais informacoes > Executar mesmo assim).\r\n');
const manifest = { builtAt: new Date().toISOString(), out: OUT, exeSha256: sha(path.join(OUT, 'Muse Studio.exe')), appFiles: [] };
(function walk(d, rel) { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); const r = rel ? rel + '/' + n : n; if (fs.statSync(p).isDirectory()) walk(p, r); else manifest.appFiles.push(r); } })(APP, '');
fs.writeFileSync(path.join(OUT, 'build-manifest.json'), JSON.stringify(manifest, null, 2));
try { fs.renameSync(path.join(OUT, 'Muse Studio.exe'), path.join(OUT, 'Muse Studio V.exe')); } catch (e) {}
console.log('BUILD OK:', OUT, '| ficheiros da app:', manifest.appFiles.length, '| exe sha256:', manifest.exeSha256.slice(0, 16) + '...');
