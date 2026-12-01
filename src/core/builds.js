'use strict';
// Build & Release Center (5.0 A3): deteccao honesta de opcoes de build e
// execucao por lista branca (comandos construidos no codigo, nunca texto
// arbitrario do usuário). O resultado valida o artefacto final.
const fs = require('fs');
const path = require('path');
const exporter = require('./exporter');
const CSC = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe';
function readPkg(root) { try { return JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')); } catch (e) { return null; } }
function detect(root) {
  const opts = []; const pkg = readPkg(root);
  const has = (f) => fs.existsSync(path.join(root, f));
  if (pkg && pkg.scripts && pkg.scripts.build) opts.push({ id: 'npm-build', label: 'Build de producao (npm run build)', kind: 'comando', cmd: 'npm run build' });
  if (pkg && pkg.scripts && pkg.scripts.test) opts.push({ id: 'npm-test', label: 'Testes (npm test)', kind: 'comando', cmd: 'npm test' });
  const csFiles = fs.existsSync(root) ? fs.readdirSync(root).filter(f => f.endsWith('.cs')) : [];
  if (csFiles.length && process.platform === 'win32' && fs.existsSync(CSC)) opts.push({ id: 'csc-exe', label: 'Compilar EXE Windows (csc.exe): ' + csFiles.join(', '), kind: 'csc', files: csFiles });
  if (has('main.py')) opts.push({ id: 'py-check', label: 'Verificar sintaxe Python (py_compile)', kind: 'comando', cmd: (process.platform === 'win32' ? 'python' : 'python3') + ' -m py_compile main.py' });
  if (has('index.html')) opts.push({ id: 'static-zip', label: 'Empacotar site estatico em ZIP', kind: 'static' });
  if (has('project.godot')) opts.push({ id: 'godot-pack', label: 'Empacotar projeto Godot em ZIP', kind: 'static' });
  return { tech: { pkg: pkg ? (pkg.name || 'node') : null, cs: csFiles.length > 0, python: has('main.py'), html: has('index.html'), godot: has('project.godot') }, options: opts };
}
async function runBuild(root, optionId, runner, opts) {
  opts = opts || {}; const det = detect(root); const opt = det.options.find(o => o.id === optionId);
  if (!opt) throw new Error('Opcao de build nao disponivel: ' + optionId);
  const started = Date.now();
  if (opt.kind === 'static') { const name = String(opts.name || path.basename(root)).replace(/[^a-zA-Z0-9-_ ]/g, '').trim() || 'site'; const dest = path.join(root, '.nexus-exports', name.replace(/\s+/g, '-') + '.zip'); const r = exporter.exportZip(root, dest, 'completo', name); const okZip = fs.existsSync(dest) && fs.statSync(dest).size > 0; return { option: opt.id, label: opt.label, code: okZip ? 0 : 1, out: 'ZIP criado: ' + r.files + ' arquivos, ' + r.zipBytes + ' bytes', artifact: dest, size: r.zipBytes, ms: Date.now() - started }; }
  if (opt.kind === 'csc') { const outName = String(opts.name || 'App').replace(/[^a-zA-Z0-9-_]/g, '') || 'App'; const dest = path.join(root, '.nexus-exports', outName + '.exe'); fs.mkdirSync(path.dirname(dest), { recursive: true }); const cmd = '"' + CSC + '" /nologo /target:winexe /out:"' + dest + '" ' + opt.files.map(f => '"' + f + '"').join(' '); const r = await runner(root, cmd, 180000); const exists = fs.existsSync(dest); return { option: opt.id, label: opt.label, code: exists ? 0 : (r.code || 1), out: String(r.out || '').slice(-1200), artifact: exists ? dest : null, size: exists ? fs.statSync(dest).size : 0, ms: Date.now() - started }; }
  const r = await runner(root, opt.cmd, 300000);
  return { option: opt.id, label: opt.label, code: r.code, out: String(r.out || '').slice(-1500), artifact: null, size: 0, ms: Date.now() - started };
}
module.exports = { detect, runBuild, CSC };
