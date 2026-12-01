'use strict';
// Workspace Manager (5.0 A2): duplicacao segura de projetos.
const fs = require('fs');
const path = require('path');
const EXCLUDE = new Set(['node_modules', '.git', '.nexus']);
function duplicateProject(src, dest) {
  const s = path.resolve(src); const d = path.resolve(dest);
  if (!fs.existsSync(s)) throw new Error('Origem inexistente: ' + s);
  if (fs.existsSync(d)) throw new Error('Destino ja existe: ' + d);
  if (d.startsWith(s + path.sep)) throw new Error('O destino nao pode ficar dentro da origem.');
  let files = 0, bytes = 0; const skipped = [];
  const walk = (from, to) => { fs.mkdirSync(to, { recursive: true }); for (const e of fs.readdirSync(from, { withFileTypes: true })) { if (EXCLUDE.has(e.name)) { skipped.push(e.name); continue; } const f = path.join(from, e.name); const t = path.join(to, e.name); if (e.isDirectory()) walk(f, t); else if (e.isFile()) { fs.copyFileSync(f, t); files++; bytes += fs.statSync(f).size; } } };
  walk(s, d);
  return { src: s, dest: d, files, bytes, skipped: [...new Set(skipped)] };
}
module.exports = { duplicateProject };
