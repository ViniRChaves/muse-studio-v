'use strict';
// Project Creator (5.0 A2): modelos de projeto REAIS. Cada modelo escreve
// arquivos completos e executaveis/uteis — nada de placeholders vazios.
// Nenhuma dependencia e instalada automaticamente.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const TEMPLATES = [
  { id: 'vazio', name: 'Projeto vazio', desc: 'So um README com a descricao.', files: (n, d) => ({ 'README.md': '# ' + n + '\n\n' + (d || 'Novo projeto.') + '\n' }) },
  { id: 'site-html', name: 'Site HTML/CSS/JS', desc: 'Pagina estatica funcional com estilo e script.', files: (n, d) => ({
    'index.html': '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + n + '</title>\n<link rel="stylesheet" href="style.css">\n</head>\n<body>\n<main><h1>' + n + '</h1><p>' + (d || 'O meu novo site.') + '</p><button id="btn">Clique-me</button><p id="out"></p></main>\n<script src="app.js"></scr' + 'ipt>\n</body>\n</html>\n',
    'style.css': 'body{font-family:system-ui,sans-serif;margin:40px;background:#0e1116;color:#e6e9ee}button{padding:8px 16px;border-radius:8px;border:0;background:#2f7cf6;color:#fff;cursor:pointer}\n',
    'app.js': "document.getElementById('btn').addEventListener('click', () => { document.getElementById('out').textContent = 'Funciona — ' + new Date().toLocaleTimeString('pt-BR'); });\n",
    'README.md': '# ' + n + '\n\nSite estatico. Abre index.html no navegador ou serve com qualquer servidor estatico.\n' }) },
  { id: 'node-api', name: 'API Node.js (sem dependencias)', desc: 'Servidor HTTP puro com rotas e JSON.', files: (n, d) => ({
    'package.json': JSON.stringify({ name: n.toLowerCase().replace(/[^a-z0-9-]+/g, '-'), version: '0.1.0', description: d || '', main: 'server.js', scripts: { start: 'node server.js' } }, null, 2) + '\n',
    'server.js': "const http = require('http');\nconst server = http.createServer((req, res) => {\n  if (req.url === '/api/health') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ok: true, ts: new Date().toISOString() })); }\n  res.writeHead(404, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'not found' }));\n});\nserver.listen(process.env.PORT || 3000, () => console.log('API em http://localhost:' + (process.env.PORT || 3000)));\n",
    'README.md': '# ' + n + '\n\nAPI Node sem dependencias. `npm start` e testa GET /api/health.\n' }) },
  { id: 'node-cli', name: 'Ferramenta de linha de comando (Node)', desc: 'CLI com argumentos e ajuda.', files: (n, d) => ({
    'package.json': JSON.stringify({ name: n.toLowerCase().replace(/[^a-z0-9-]+/g, '-'), version: '0.1.0', description: d || '', bin: { cli: 'cli.js' }, scripts: { start: 'node cli.js' } }, null, 2) + '\n',
    'cli.js': "#!/usr/bin/env node\nconst args = process.argv.slice(2);\nif (args.includes('--help') || args.includes('-h')) { console.log('Uso: cli [--help] [nome]'); process.exit(0); }\nconsole.log('Ola' + (args[0] ? ', ' + args[0] : '') + '! Edita cli.js para crescer.');\n",
    'README.md': '# ' + n + '\n\nCLI Node. `node cli.js --help`.\n' }) },
  { id: 'python', name: 'Projeto Python', desc: 'Script principal com testes basicos.', files: (n, d) => ({
    'main.py': '"""' + n + ' — ponto de entrada."""\n\n\ndef main() -> None:\n    print("Ola de ' + n + '")\n\n\nif __name__ == "__main__":\n    main()\n',
    'test_main.py': 'import main\n\n\ndef test_main_runs(capsys):\n    main.main()\n    assert "Ola" in capsys.readouterr().out\n',
    'README.md': '# ' + n + '\n\nPython 3. Corre `python main.py`; testes com `python -m pytest` (se o pytest estiver instalado).\n' }) },
  { id: 'electron', name: 'Aplicativo desktop Electron', desc: 'Esqueleto Electron minimo e real.', files: (n, d) => ({
    'package.json': JSON.stringify({ name: n.toLowerCase().replace(/[^a-z0-9-]+/g, '-'), version: '0.1.0', description: d || '', main: 'main.js', scripts: { start: 'electron .' }, devDependencies: { electron: '^33.0.0' } }, null, 2) + '\n',
    'main.js': "const { app, BrowserWindow } = require('electron');\napp.whenReady().then(() => { const w = new BrowserWindow({ width: 900, height: 640 }); w.loadFile('index.html'); });\napp.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });\n",
    'index.html': '<!DOCTYPE html>\n<html lang="pt-BR"><head><meta charset="utf-8"><title>' + n + '</title></head><body><h1>' + n + '</h1><p>App Electron — instala dependencias com npm install (requer rede) e corre npm start.</p></body></html>\n',
    'README.md': '# ' + n + '\n\nElectron. `npm install` (instala o Electron — acao explicita sua) e `npm start`.\n' }) },
  { id: 'jogo-html5', name: 'Jogo HTML5 (canvas)', desc: 'Loop de jogo com jogador movel.', files: (n, d) => ({
    'index.html': '<!DOCTYPE html>\n<html lang="pt-BR"><head><meta charset="utf-8"><title>' + n + '</title><style>body{margin:0;background:#0b0e13;display:grid;place-items:center;height:100vh}canvas{background:#131824;border:1px solid #2a3040}</style></head><body><canvas id="g" width="640" height="400"></canvas><script src="game.js"></scr' + 'ipt></body></html>\n',
    'game.js': "const c = document.getElementById('g').getContext('2d'); const p = { x: 300, y: 180, s: 4 }; const keys = {};\naddEventListener('keydown', e => keys[e.key] = true); addEventListener('keyup', e => keys[e.key] = false);\n(function loop() { if (keys.ArrowLeft) p.x -= p.s; if (keys.ArrowRight) p.x += p.s; if (keys.ArrowUp) p.y -= p.s; if (keys.ArrowDown) p.y += p.s; c.clearRect(0, 0, 640, 400); c.fillStyle = '#57c7ff'; c.fillRect(p.x, p.y, 24, 24); c.fillStyle = '#e6e9ee'; c.fillText('Setas para mover', 12, 20); requestAnimationFrame(loop); })();\n",
    'README.md': '# ' + n + '\n\nJogo HTML5 em canvas. Abre index.html.\n' }) },
  { id: 'godot', name: 'Projeto Godot 4', desc: 'project.godot + cena principal em texto.', files: (n, d) => ({
    'project.godot': '; Engine configuration file.\nconfig_version=5\n\n[application]\nconfig/name="' + n + '"\nrun/main_scene="res://main.tscn"\n\n[rendering]\nrenderer/rendering_method="gl_compatibility"\n',
    'main.gd': 'extends Node2D\n\nfunc _ready() -> void:\n\tprint("' + n + ' arrancou")\n',
    'main.tscn': '[gd_scene load_steps=2 format=3]\n\n[ext_resource type="Script" path="res://main.gd" id="1"]\n\n[node name="Main" type="Node2D"]\nscript = ExtResource("1")\n',
    'README.md': '# ' + n + '\n\nProjeto Godot 4.x. Abre a pasta no Godot e corre a cena principal.\n' }) },
  { id: 'lib-js', name: 'Biblioteca JavaScript', desc: 'Modulo reutilizavel com teste.', files: (n, d) => ({
    'package.json': JSON.stringify({ name: n.toLowerCase().replace(/[^a-z0-9-]+/g, '-'), version: '0.1.0', description: d || '', main: 'index.js', scripts: { test: 'node test.js' } }, null, 2) + '\n',
    'index.js': "'use strict';\nfunction exemplo(x) { return x; }\nmodule.exports = { exemplo };\n",
    'test.js': "const assert = require('assert'); const lib = require('./index'); assert.strictEqual(lib.exemplo(42), 42); console.log('OK');\n",
    'README.md': '# ' + n + '\n\nBiblioteca JS. `npm test`.\n' }) },
  { id: 'automacao', name: 'Automacao (Node)', desc: 'Script de automacao com registro.', files: (n, d) => ({
    'package.json': JSON.stringify({ name: n.toLowerCase().replace(/[^a-z0-9-]+/g, '-'), version: '0.1.0', description: d || '', scripts: { start: 'node run.js' } }, null, 2) + '\n',
    'run.js': "'use strict';\n// Automacao: descreve os passos, executa com registro e sai com codigo util.\nfunction passo(nome, fn) { try { const r = fn(); console.log('[ok]', nome, r || ''); } catch (e) { console.error('[erro]', nome, e.message); process.exitCode = 1; } }\npasso('arranque', () => new Date().toISOString());\nconsole.log('Terminado.');\n",
    'README.md': '# ' + n + '\n\nAutomacao Node. `npm start`.\n' }) }
];

function sanitizeName(name) { const s = String(name || '').trim().replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').slice(0, 80); if (!s || s === '.' || s === '..') throw new Error('Nome de projeto invalido.'); return s; }
function listTemplates() { return TEMPLATES.map(t => ({ id: t.id, name: t.name, desc: t.desc })); }
function createFromTemplate(parentDir, rawName, templateId, opts) {
  opts = opts || {};
  const t = TEMPLATES.find(x => x.id === templateId); if (!t) throw new Error('Modelo desconhecido: ' + templateId);
  const name = sanitizeName(rawName);
  const dir = path.join(parentDir, name);
  if (fs.existsSync(dir)) throw new Error('Ja existe uma pasta com esse nome: ' + dir);
  fs.mkdirSync(dir, { recursive: true });
  const files = t.files(name, String(opts.description || '').slice(0, 500));
  const written = [];
  for (const [rel, content] of Object.entries(files)) { const abs = path.join(dir, rel); fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, content); written.push(rel); }
  if (opts.instructions) fs.writeFileSync(path.join(dir, 'INSTRUCOES.md'), '# Instrucoes do projeto\n\n' + String(opts.instructions).slice(0, 4000) + '\n');
  return { dir, name, files: written, sanitizedFrom: String(rawName || '').trim() !== name ? String(rawName || '') : null };
}
function gitInit(dir) {
  return new Promise((resolve) => { execFile('git', ['init', '-q'], { cwd: dir, timeout: 20000, windowsHide: true }, (err) => { if (err) return resolve({ git: false, reason: String(err.message || err).slice(0, 120) }); execFile('git', ['add', '-A'], { cwd: dir, timeout: 20000, windowsHide: true }, () => resolve({ git: true })); }); });
}
module.exports = { listTemplates, createFromTemplate, sanitizeName, gitInit, TEMPLATES };
