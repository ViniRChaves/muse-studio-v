'use strict';
// Acesso a arquivos RESTRITO a pasta do projeto aberto. resolveInside valida o
// caminho logico E o caminho real (realpath), bloqueando fugas por symlinks e
// juncoes. Operacoes destrutivas passam por confirmacao na UI; a exclusao usa
// a Lixeira do Windows (shell.trashItem no processo principal).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const SKIP = new Set(['node_modules', '.git', 'dist', '.muser']);
function resolveInside(root, rel) {
  if (rel && String(rel).includes('\0')) throw new Error('Caminho invalido (byte nulo).');
  const rootAbs = path.resolve(root);
  const abs = path.resolve(rootAbs, rel || '.');
  const ci = process.platform === 'win32';
  const cmp = (x) => ci ? x.toLowerCase() : x;
  if (cmp(abs) !== cmp(rootAbs) && !cmp(abs).startsWith(cmp(rootAbs + path.sep))) throw new Error('Caminho fora da pasta do projeto: ' + rel);
  // Caminho real: se o destino (ou o ancestral existente mais proximo) for um
  // symlink/juncao para fora da raiz real, rejeita.
  let rootReal = rootAbs; try { rootReal = fs.realpathSync(rootAbs); } catch (e) {}
  let probe = abs;
  while (!fs.existsSync(probe) && probe.length > rootAbs.length) probe = path.dirname(probe);
  try {
    const real = fs.realpathSync(probe);
    if (real !== rootReal && !real.startsWith(rootReal + path.sep)) throw new Error('Caminho real fora da pasta do projeto (link/juncao): ' + rel);
  } catch (e) { if (/fora da pasta/.test(e.message)) throw e; }
  return abs;
}
function listTree(root, rel = '.', depth = 0, out = []) {
  const abs = resolveInside(root, rel);
  let entries; try { entries = fs.readdirSync(abs, { withFileTypes: true }); } catch (e) { return out; }
  entries.sort((a, b) => (a.isDirectory() === b.isDirectory() ? a.name.localeCompare(b.name) : a.isDirectory() ? -1 : 1));
  for (const e of entries) {
    if (SKIP.has(e.name)) continue;
    const childRel = path.join(rel, e.name);
    out.push({ name: e.name, rel: childRel, dir: e.isDirectory(), depth });
    if (e.isDirectory() && depth < 5) listTree(root, childRel, depth + 1, out);
    if (out.length > 900) break;
  }
  return out;
}
function listDir(root, rel = '.') {
  const abs = resolveInside(root, rel);
  let entries; try { entries = fs.readdirSync(abs, { withFileTypes: true }); } catch (e) { return []; }
  entries.sort((a, b) => (a.isDirectory() === b.isDirectory() ? a.name.localeCompare(b.name) : a.isDirectory() ? -1 : 1));
  const depth = !rel || rel === '.' ? 0 : rel.split(path.sep).length;
  const out = [];
  for (const e of entries) {
    if (SKIP.has(e.name)) continue;
    out.push({ name: e.name, rel: path.join(rel === '.' ? '' : rel, e.name), dir: e.isDirectory(), depth });
  }
  return out;
}
function statOf(root, rel) { const abs = resolveInside(root, rel); const st = fs.statSync(abs); return { size: st.size, mtime: st.mtime.toISOString(), dir: st.isDirectory(), abs }; }
function readFile(root, rel) {
  const abs = resolveInside(root, rel);
  const st = fs.statSync(abs);
  if (st.size > 1048576) throw new Error('Arquivo demasiado grande para o editor (max 1 MB).');
  const buf = fs.readFileSync(abs);
  if (buf.includes(0)) throw new Error('Arquivo binario - nao editavel no editor.');
  return { content: buf.toString('utf8'), size: st.size, mtime: st.mtime.toISOString(), hash: crypto.createHash('sha256').update(buf).digest('hex') };
}
function writeFile(root, rel, content, expectedHash) {
  const abs = resolveInside(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  if (expectedHash && fs.existsSync(abs)) {
    const cur = crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
    if (cur !== expectedHash) { const err = new Error('Conflito de edicao: o arquivo mudou no disco desde que foi lido (hash atual ' + cur.slice(0, 12) + '). Recarrega antes de gravar; nada foi sobrescrito.'); err.code = 'NEXUS_CONFLICT'; err.currentHash = cur; throw err; }
  }
  const tmp = abs + '.nexus-tmp-' + process.pid;
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, abs);
  return { saved: rel, bytes: Buffer.byteLength(content), hash: crypto.createHash('sha256').update(Buffer.from(content, 'utf8')).digest('hex') };
}
function writeBase64(root, rel, b64) {
  const abs = resolveInside(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const buf = Buffer.from(b64, 'base64');
  const tmp = abs + '.nexus-tmp-' + process.pid;
  fs.writeFileSync(tmp, buf);
  fs.renameSync(tmp, abs);
  return { saved: rel, bytes: buf.length };
}
function createFile(root, rel) { const abs = resolveInside(root, rel); if (fs.existsSync(abs)) throw new Error('Ja existe: ' + rel); fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, '', 'utf8'); return { created: rel }; }
function createDir(root, rel) { const abs = resolveInside(root, rel); if (fs.existsSync(abs)) throw new Error('Ja existe: ' + rel); fs.mkdirSync(abs, { recursive: true }); return { created: rel }; }
function uniqueTarget(root, rel) {
  let cand = rel; let n = 1;
  const ext = path.extname(rel); const base = ext ? rel.slice(0, -ext.length) : rel;
  while (fs.existsSync(resolveInside(root, cand))) { n++; cand = base + ' (' + n + ')' + ext; }
  return cand;
}
function rename(root, rel, newName) {
  if (!newName || /[\\/:*?"<>|]/.test(newName)) throw new Error('Nome invalido.');
  const from = resolveInside(root, rel);
  const toRel = path.join(path.dirname(rel), newName);
  const to = resolveInside(root, toRel);
  if (fs.existsSync(to)) throw new Error('Ja existe um item com esse nome.');
  fs.renameSync(from, to); return { from: rel, to: toRel };
}
function duplicate(root, rel) { const from = resolveInside(root, rel); const toRel = uniqueTarget(root, rel.replace(/(\.[^.]+)?$/, (m) => ' - copia' + (m || ''))); const to = resolveInside(root, toRel); fs.cpSync(from, to, { recursive: true }); return { from: rel, to: toRel }; }
function copyInto(root, srcRel, destDirRel) { const from = resolveInside(root, srcRel); let toRel = path.join(destDirRel || '.', path.basename(srcRel)); if (fs.existsSync(resolveInside(root, toRel))) toRel = uniqueTarget(root, toRel); const to = resolveInside(root, toRel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(from, to, { recursive: true }); return { from: srcRel, to: toRel }; }
function moveInto(root, srcRel, destDirRel) { const r = copyInto(root, srcRel, destDirRel); fs.rmSync(resolveInside(root, srcRel), { recursive: true, force: true }); return r; }
function copyExternalIn(root, absSrc, destDirRel) {
  if (!fs.existsSync(absSrc)) throw new Error('Origem inexistente.');
  let toRel = path.join(destDirRel || '.', path.basename(absSrc));
  if (fs.existsSync(resolveInside(root, toRel))) toRel = uniqueTarget(root, toRel);
  const to = resolveInside(root, toRel);
  fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(absSrc, to, { recursive: true });
  return { to: toRel };
}
function deleteFile(root, rel) { const abs = resolveInside(root, rel); fs.rmSync(abs, { recursive: false }); return { deleted: rel }; }
module.exports = { resolveInside, listTree, listDir, readFile, writeFile, writeBase64, createFile, createDir, rename, duplicate, copyInto, moveInto, copyExternalIn, statOf, deleteFile };
