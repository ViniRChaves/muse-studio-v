'use strict';
/* RELEASE INTEGRITY GATE (estrutural) — POLISH & RELIABILITY 6.2.1.
   Verifica o conteudo EFETIVAMENTE empacotado (resources/app, asar:false):
   ficheiros obrigatorios, padroes minimos, modulos nativos e todas as
   referencias locais do index.html. Sai com codigo 1 se faltar algo —
   a publicacao fica bloqueada. Uso: node tools/verify-package.js <appDir> */
const fs = require('fs'); const path = require('path');
const appDir = process.argv[2];
if (!appDir || !fs.existsSync(appDir)) { console.error('USO: node tools/verify-package.js <appDir> (pasta resources/app do pacote)'); process.exit(2); }
const missing = []; const notes = [];
const has = (rel) => fs.existsSync(path.join(appDir, rel));
function need(rel, why) { if (!has(rel)) missing.push(rel + (why ? ' (' + why + ')' : '')); }
function walk(dir, out) { out = out || []; if (!fs.existsSync(dir)) return out; for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, out); else out.push(p); } return out; }
// 1. Núcleo da aplicação
for (const f of ['main.js', 'preload.js', 'package.json', 'renderer/index.html', 'renderer/app.js', 'renderer/style.css', 'renderer/i18n.js', 'renderer/icon.png', 'assets/nexus.ico', 'assets/icon-512.png']) need(f, 'nucleo');
// 2. Vendor gerado (BUG-004): Monaco + xterm completos, com licencas
for (const f of ['renderer/vendor/monaco/vs/loader.js', 'renderer/vendor/monaco/vs/editor/editor.main.js', 'renderer/vendor/monaco/vs/editor/editor.main.css', 'renderer/vendor/monaco/LICENSE', 'renderer/vendor/xterm/xterm.js', 'renderer/vendor/xterm/xterm.css', 'renderer/vendor/xterm/addon-fit.js', 'renderer/vendor/xterm/LICENSE', 'renderer/vendor/xterm/LICENSE-addon-fit']) need(f, 'vendor');
const monacoFiles = walk(path.join(appDir, 'renderer/vendor/monaco'));
if (monacoFiles.length < 100) missing.push('renderer/vendor/monaco com apenas ' + monacoFiles.length + ' ficheiros (esperados >= 100)');
if (!monacoFiles.some(f => /assets[\\/]editor\.worker-[^\\/]+\.js$/.test(f))) missing.push('renderer/vendor/monaco/vs/assets/editor.worker-*.js (worker do Monaco)');
// 3. Modulos core e skills
const coreFiles = fs.existsSync(path.join(appDir, 'core')) ? fs.readdirSync(path.join(appDir, 'core')).filter(f => f.endsWith('.js')) : [];
if (coreFiles.length < 40) missing.push('core/ com apenas ' + coreFiles.length + ' modulos JS (esperados >= 40)');
for (const f of ['db.js', 'term.js', 'bridge.js', 'markdown.js', 'templates.js']) if (!coreFiles.includes(f)) missing.push('core/' + f + ' (modulo critico)');
const skills = fs.existsSync(path.join(appDir, 'skills')) ? fs.readdirSync(path.join(appDir, 'skills')) : [];
if (skills.length < 16) missing.push('skills/ com apenas ' + skills.length + ' entradas (esperadas >= 16)');
// 4. Modulos nativos compilados para a plataforma do pacote
for (const mod of ['better-sqlite3', '@lydell']) {
  const dir = path.join(appDir, 'node_modules', mod);
  if (!fs.existsSync(dir)) { missing.push('node_modules/' + mod + ' (modulo nativo ausente)'); continue; }
  if (!walk(dir).some(f => f.endsWith('.node'))) missing.push('node_modules/' + mod + ' sem binario .node para esta plataforma');
}
// 5. Referencias locais do index.html têm de existir no pacote
const html = has('renderer/index.html') ? fs.readFileSync(path.join(appDir, 'renderer/index.html'), 'utf8') : '';
for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) { const ref = m[1]; if (/^[a-z][a-z0-9+.-]*:/i.test(ref) || ref.startsWith('#')) continue; if (!has(path.join('renderer', ref))) missing.push('referencia do index.html sem ficheiro: renderer/' + ref); }
// Resultado
let version = '?'; try { version = JSON.parse(fs.readFileSync(path.join(appDir, 'package.json'), 'utf8')).version; } catch (e) {}
console.log('verify-package: ' + appDir + ' (versao ' + version + ')');
console.log('  monaco: ' + monacoFiles.length + ' ficheiros | core: ' + coreFiles.length + ' modulos | skills: ' + skills.length);
if (missing.length) { console.error('RELEASE INTEGRITY GATE: FALHOU — ' + missing.length + ' item(ns) em falta:'); for (const m of missing) console.error('  MISSING ' + m); process.exit(1); }
console.log('RELEASE INTEGRITY GATE (estrutural): PASS');
