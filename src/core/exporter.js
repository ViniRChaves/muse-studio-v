'use strict';
// Export Center (5.0 A3): recolha de arquivos com exclusao de segredos,
// manifesto com hashes e exportacao de conversas.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zip = require('./zip');
const secretscan = require('./secretscan');
const BRAND = require('./brand');
const EXCLUDE_DIRS = new Set(['node_modules', '.git', '.nexus', 'dist', '.cache', '__pycache__']);
const SECRET_FILE = /(^|\/)\.env(\..*)?$|(^|\/)id_(rsa|ed25519)(\.pub)?$|\.(pem|key|p12|pfx)$|(^|\/)credentials(\..*)?$|(^|\/)\.npmrc$/i;
const CODE_EXT = new Set(['.js', '.ts', '.tsx', '.jsx', '.py', '.cs', '.gd', '.html', '.css', '.json', '.md', '.yml', '.yaml', '.toml', '.sh', '.bat', '.sql', '.xml']);
const ASSET_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.wav', '.mp3', '.ogg', '.aseprite', '.ttf', '.otf']);
const DOC_EXT = new Set(['.md', '.txt', '.rst', '.adoc']);
const MAX_FILE = 25 * 1024 * 1024;
function walk(root) { const out = []; const rec = (dir, rel) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const r = rel ? rel + '/' + e.name : e.name; if (e.isDirectory()) { if (!EXCLUDE_DIRS.has(e.name)) rec(path.join(dir, e.name), r); } else if (e.isFile()) out.push(r); } }; rec(root, ''); return out; }
function collect(root, scope) {
  const all = walk(root); const included = []; const excluded = [];
  for (const rel of all) {
    if (SECRET_FILE.test(rel)) { excluded.push({ rel, reason: 'segredo/credencial' }); continue; }
    const ext = path.extname(rel).toLowerCase();
    if (scope === 'codigo' && !CODE_EXT.has(ext)) { excluded.push({ rel, reason: 'fora do ambito codigo' }); continue; }
    if (scope === 'assets' && !ASSET_EXT.has(ext)) { excluded.push({ rel, reason: 'fora do ambito assets' }); continue; }
    if (scope === 'docs' && !DOC_EXT.has(ext)) { excluded.push({ rel, reason: 'fora do ambito docs' }); continue; }
    const size = fs.statSync(path.join(root, rel)).size;
    if (size > MAX_FILE) { excluded.push({ rel, reason: 'maior que 25 MB' }); continue; }
    included.push({ rel, size });
  }
  const warnings = [];
  for (const f of included) { const findings = secretscan.scanFile(path.join(root, f.rel)); if (findings.length) warnings.push({ rel: f.rel, findings }); }
  return { included, excluded, totalBytes: included.reduce((a, f) => a + f.size, 0), warnings };
}
function exportZip(root, destZip, scope, projectName) {
  const c = collect(root, scope || 'completo');
  const entries = []; const manifestFiles = [];
  for (const f of c.included) { const data = fs.readFileSync(path.join(root, f.rel)); const sha = crypto.createHash('sha256').update(data).digest('hex'); manifestFiles.push({ path: f.rel, size: f.size, sha256: sha }); entries.push({ name: f.rel, data }); }
  const manifest = { app: BRAND.title, kind: 'exportacao-projeto', project: projectName || path.basename(root), scope: scope || 'completo', exportedAt: new Date().toISOString(), files: manifestFiles, excluded: c.excluded, secretWarnings: c.warnings };
  entries.push({ name: 'MANIFESTO-EXPORTACAO.json', data: JSON.stringify(manifest, null, 2) });
  const buf = zip.createZip(entries);
  fs.mkdirSync(path.dirname(destZip), { recursive: true }); fs.writeFileSync(destZip, buf);
  return { dest: destZip, files: manifestFiles.length, bytes: c.totalBytes, zipBytes: buf.length, excluded: c.excluded.length, warnings: c.warnings, manifest };
}
function exportAssets(root, destDir) {
  const c = collect(root, 'assets'); fs.mkdirSync(destDir, { recursive: true }); const copied = [];
  for (const f of c.included) { const to = path.join(destDir, f.rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(root, f.rel), to); copied.push(f.rel); }
  fs.writeFileSync(path.join(destDir, 'MANIFESTO-ASSETS.json'), JSON.stringify({ exportedAt: new Date().toISOString(), files: copied }, null, 2));
  return { dest: destDir, files: copied.length };
}
function conversationText(messages, format, title) {
  if (format === 'json') return JSON.stringify({ title, exportedAt: new Date().toISOString(), messages }, null, 2);
  if (format === 'html') { const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(title) + '</title></head><body><h1>' + esc(title) + '</h1>' + messages.map(m => '<section><h3>' + esc(m.role) + ' · ' + esc(m.created_at || '') + '</h3><pre>' + esc(m.content) + '</pre></section>').join('') + '</body></html>'; }
  const lines = messages.map(m => (format === 'md' ? '## ' + m.role + (m.created_at ? ' · ' + m.created_at : '') + '\n\n' + m.content : '[' + (m.created_at || '') + '] ' + m.role + ': ' + m.content));
  return (format === 'md' ? '# ' + title + '\n\n' : title + '\n\n') + lines.join('\n\n');
}
module.exports = { collect, exportZip, exportAssets, conversationText, SECRET_FILE };
