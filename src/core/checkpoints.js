'use strict';
// Checkpoints REAIS: copia integral da arvore do projeto (sem node_modules/.git/
// dist) para a pasta de dados do app, com manifesto. Restaurar faz espelho
// (arquivos novos sao removidos, .git e sempre preservado) e cria antes um
// checkpoint de seguranca do estado atual.
const fs = require('fs');
const path = require('path');
const SKIP = new Set(['node_modules', '.git', 'dist']);
const { resolveInside } = require('./files');
function safeCpId(cpId) { const id = String(cpId || ''); if (!/^[0-9A-Za-z-]+$/.test(id) || id.includes('..')) throw new Error('ID de checkpoint invalido.'); return id; }
function safeRel(root, rel) { return resolveInside(root, String(rel)); }
const MAX_FILE = Number(process.env.NEXUS_CP_MAX_FILE || 268435456); // 256 MB explicito, configuravel
function walk(root, rel, out) {
  const abs = path.join(root, rel);
  let entries; try { entries = fs.readdirSync(abs, { withFileTypes: true }); } catch (e) { return; }
  for (const e of entries) {
    if (SKIP.has(e.name)) continue;
    const r = path.join(rel, e.name);
    if (e.isDirectory()) walk(root, r, out);
    else if (e.isFile()) { const st = fs.statSync(path.join(root, r)); if (st.size <= MAX_FILE) out.push({ rel: r, size: st.size }); else (out.skipped = out.skipped || []).push({ rel: r, size: st.size, reason: 'excede o limite explicito de checkpoint de ' + MAX_FILE + ' bytes' }); }
  }
}
function cpDir(base, projectId) { return path.join(base, 'checkpoints', String(projectId)); }
function create(base, projectId, root, label) {
  const id = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = path.join(cpDir(base, projectId), id);
  const files = []; walk(root, '.', files);
  for (const f of files) {
    const dest = path.join(dir, 'files', f.rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(root, f.rel), dest);
  }
  const manifest = { id, label: label || '', createdAt: new Date().toISOString(), root, files: Array.from(files), skipped: files.skipped || [] };
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return manifest;
}
function list(base, projectId) {
  const d = cpDir(base, projectId);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).sort().reverse().map(id => { try { return JSON.parse(fs.readFileSync(path.join(d, id, 'manifest.json'), 'utf8')); } catch (e) { return null; } }).filter(Boolean);
}
function restore(base, projectId, root, cpIdRaw) {
  const cpId = safeCpId(cpIdRaw);
  const dir = path.join(cpDir(base, projectId), cpId);
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const safety = create(base, projectId, root, 'antes-de-restaurar-' + cpId);
  const keep = new Set(manifest.files.map(f => f.rel));
  const current = []; walk(root, '.', current);
  for (const f of current) if (!keep.has(f.rel)) fs.rmSync(safeRel(root, f.rel), { force: true });
  for (const f of manifest.files) {
    const dest = safeRel(root, f.rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(dir, 'files', f.rel), dest);
  }
  return { restored: cpId, files: manifest.files.length, safetyCheckpoint: safety.id };
}
module.exports = { create, list, restore, safeCpId };
