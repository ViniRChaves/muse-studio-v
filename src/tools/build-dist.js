'use strict';
// Build reproduzivel do MUSE STUDIO V (FOUNDATION): monta a pasta da aplicacao
// (runtime Electron 45.5.0 oficial + app + node_modules Windows com
// better-sqlite3 13.2.0 N-API + Monaco vendored) numa unica execucao.
// Runtime: NEXUS_ELECTRON_RUNTIME ou ~/muse-studio-runtimes/electron-45.5.0
// Modulos Windows: NEXUS_WIN_MODULES ou ~/muse-studio-runtimes/node_modules-win
// Uso: node tools/build-dist.js [pastaSaida]
const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const SRC = path.join(__dirname, '..');
const RUNTIME_DIR = process.env.NEXUS_ELECTRON_RUNTIME || path.join(process.env.HOME, 'muse-studio-runtimes', 'electron-45.5.0');
const WIN_MODULES = process.env.NEXUS_WIN_MODULES || path.join(process.env.HOME, 'muse-studio-runtimes', 'node_modules-win');
const V3_APP3 = path.join(process.env.HOME, 'muse-studio-build', 'app3');
const OUT = process.argv[2] || path.join(SRC, '..', 'dist', 'Muse Studio Nexus');
function cp(src, dst) { fs.cpSync(src, dst, { recursive: true }); }
function sha(p) { return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); }
const EXE_CANDIDATES = ['electron.exe', 'Muse Studio.exe', 'Muse Studio V.exe'];
if (!EXE_CANDIDATES.some(n => fs.existsSync(path.join(RUNTIME_DIR, n)))) throw new Error('Runtime Electron nao encontrado em ' + RUNTIME_DIR);
if (!fs.existsSync(path.join(WIN_MODULES, 'better-sqlite3'))) throw new Error('node_modules Windows nao encontrado em ' + WIN_MODULES);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'resources', 'app'), { recursive: true });
// 1) runtime Electron (exceto resources, que e substituido pela nossa app)
for (const name of fs.readdirSync(RUNTIME_DIR)) { if (name === 'resources') continue; cp(path.join(RUNTIME_DIR, name), path.join(OUT, name)); }
// 2) aplicacao
const APP = path.join(OUT, 'resources', 'app');
for (const f of ['main.js', 'preload.js', 'package.json']) cp(path.join(SRC, f), path.join(APP, f));
for (const d of ['core', 'skills', 'assets', 'tests']) cp(path.join(SRC, d), path.join(APP, d));
cp(path.join(SRC, 'renderer'), path.join(APP, 'renderer'));
const VENDOR_SRC = fs.existsSync(path.join(SRC, 'renderer', 'vendor')) ? path.join(SRC, 'renderer', 'vendor') : path.join(V3_APP3, 'renderer', 'vendor');
cp(VENDOR_SRC, path.join(APP, 'renderer', 'vendor')); // Monaco 0.45 vendored (MIT)
cp(WIN_MODULES, path.join(APP, 'node_modules'));
// FOUNDATION perf: a pasta deps/ do better-sqlite3 sao fontes C do SQLite
// (build-time apenas, ~10 MB) — o runtime carrega prebuilds/win32-x64.node.
fs.rmSync(path.join(APP, 'node_modules', 'better-sqlite3', 'deps'), { recursive: true, force: true });
cp(path.join(SRC, 'assets', 'nexus.ico'), path.join(OUT, 'nexus.ico'));
for (const lf of fs.readdirSync(path.join(OUT, 'locales'))) { if (!['en-US.pak', 'pt-BR.pak'].includes(lf)) fs.rmSync(path.join(OUT, 'locales', lf), { force: true }); }
fs.writeFileSync(path.join(OUT, 'LEIA-ME.txt'), 'Muse Studio V — Develop without limits.\r\nExecuta "Muse Studio V.exe". Os teus dados (projetos, sessoes, definicoes) sao os mesmos desde a v3: %APPDATA%\\muse-studio.\r\nSem assinatura digital: o Windows SmartScreen pode avisar na primeira execucao (Mais informacoes > Executar mesmo assim).\r\n');
const exeFound = EXE_CANDIDATES.find(n => fs.existsSync(path.join(OUT, n)));
const manifest = { builtAt: new Date().toISOString(), out: OUT, electronVersion: '45.5.0', exeSha256: sha(path.join(OUT, exeFound)), appFiles: [] };
(function walk(d, rel) { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); const r = rel ? rel + '/' + n : n; if (fs.statSync(p).isDirectory()) walk(p, r); else manifest.appFiles.push(r); } })(APP, '');
fs.writeFileSync(path.join(OUT, 'build-manifest.json'), JSON.stringify(manifest, null, 2));
if (exeFound !== 'Muse Studio V.exe') fs.renameSync(path.join(OUT, exeFound), path.join(OUT, 'Muse Studio V.exe'));
console.log('BUILD OK:', OUT, '| ficheiros da app:', manifest.appFiles.length, '| exe sha256:', manifest.exeSha256.slice(0, 16) + '...');
