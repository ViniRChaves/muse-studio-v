'use strict';
// Time Machine 2.0 (FOUNDATION): checkpoints com deduplicacao por hash
// (blob store por projeto), verificacao de integridade, restauro com
// staging + checkpoint de seguranca obrigatorio + jornal de restauros,
// restauro seletivo, diff, retencao com GC de blobs e exclusao de
// credenciais por politica. Compativel com checkpoints v1 (pasta files/ +
// manifesto sem hashes): listar e restaurar continuam a funcionar.
//
// Honestidade: o restauro NAO e globalmente atomico (o sistema de
// ficheiros nao oferece essa garantia); e encenado, verificado e
// journalizado, e o checkpoint de seguranca permite recuperar do estado
// anterior. Se o checkpoint de seguranca falhar, o restauro e abortado.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { resolveInside } = require('./files');
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.muser', '.cache', '__pycache__']);
const SECRET_RE = /(^|\/)\.env($|\.)|\.(pem|key|p12|pfx)$|(^|\/)id_(rsa|ed25519)$|(^|\/)\.git-credentials$|(^|\/)\.npmrc$/;
const MAX_FILE = Number(process.env.NEXUS_CP_MAX_FILE || 268435456);
function safeCpId(cpId) { const id = String(cpId || ''); if (!/^[0-9A-Za-z-]+$/.test(id) || id.includes('..')) throw new Error('ID de checkpoint invalido.'); return id; }
function safeRel(root, rel) { return resolveInside(root, String(rel)); }
function cpDir(base, projectId) { return path.join(base, 'checkpoints', String(projectId)); }
function blobPath(base, projectId, sha) { return path.join(cpDir(base, projectId), 'blobs', sha.slice(0, 2), sha); }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
function walk(root, rel, out, opts) {
  const abs = path.join(root, rel);
  let entries; try { entries = fs.readdirSync(abs, { withFileTypes: true }); } catch (e) { return; }
  const extraSkip = (opts && opts.extraSkipDirs) || [];
  for (const e of entries) {
    if (SKIP_DIRS.has(e.name) || extraSkip.includes(e.name)) continue;
    const r = path.join(rel, e.name);
    if (e.isDirectory()) walk(root, r, out, opts);
    else if (e.isFile()) {
      const relNorm = r.replace(/\\/g, '/');
      if (SECRET_RE.test(relNorm)) { (out.skipped = out.skipped || []).push({ rel: r, reason: 'excluido por politica de seguranca (credencial/chave)' }); continue; }
      const st = fs.statSync(path.join(root, r));
      if (st.size <= MAX_FILE) out.push({ rel: r, size: st.size });
      else (out.skipped = out.skipped || []).push({ rel: r, size: st.size, reason: 'excede o limite explicito de checkpoint de ' + MAX_FILE + ' bytes' });
    }
  }
}
function loadManifest(base, projectId, cpId) {
  const id = safeCpId(cpId);
  return JSON.parse(fs.readFileSync(path.join(cpDir(base, projectId), id, 'manifest.json'), 'utf8'));
}
function create(base, projectId, root, label, opts) {
  opts = opts || {};
  const id = new Date().toISOString().replace(/[:.]/g, '-') + '-' + crypto.randomBytes(2).toString('hex');
  const dir = path.join(cpDir(base, projectId), id);
  const files = []; walk(root, '.', files, opts);
  let bytesLogical = 0, bytesStored = 0;
  try {
    for (const f of files) {
      const buf = fs.readFileSync(path.join(root, f.rel));
      f.sha256 = sha256(buf); bytesLogical += f.size;
      const bp = blobPath(base, projectId, f.sha256);
      if (!fs.existsSync(bp)) { fs.mkdirSync(path.dirname(bp), { recursive: true }); const tmp = bp + '.tmp-' + process.pid; fs.writeFileSync(tmp, buf); fs.renameSync(tmp, bp); bytesStored += f.size; }
    }
    const manifest = { id, label: label || '', createdAt: new Date().toISOString(), root, format: 2, files: Array.from(files), skipped: files.skipped || [], stats: { bytesLogical, bytesStored } };
    fs.mkdirSync(dir, { recursive: true });
    const mtmp = path.join(dir, 'manifest.json.tmp-' + process.pid);
    fs.writeFileSync(mtmp, JSON.stringify(manifest, null, 2)); fs.renameSync(mtmp, path.join(dir, 'manifest.json'));
    if (opts.retention) { try { prune(base, projectId, opts.retention); } catch (e) {} }
    return manifest;
  } catch (e) {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e2) {}
    throw e;
  }
}
function list(base, projectId) {
  const d = cpDir(base, projectId);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter(x => !x.startsWith('.') && x !== 'blobs').sort().reverse().map(id => { try { return JSON.parse(fs.readFileSync(path.join(d, id, 'manifest.json'), 'utf8')); } catch (e) { return null; } }).filter(Boolean);
}
function verify(base, projectId, cpId) {
  const manifest = loadManifest(base, projectId, cpId);
  if (manifest.format !== 2) return { ok: null, legacy: true, checked: 0, corrupt: [], missing: [] };
  const corrupt = [], missing = [];
  for (const f of manifest.files) {
    if (!f.sha256 || !/^[0-9a-f]{64}$/.test(f.sha256)) { corrupt.push(f.rel); continue; }
    const bp = blobPath(base, projectId, f.sha256);
    if (!fs.existsSync(bp)) { missing.push(f.rel); continue; }
    if (sha256(fs.readFileSync(bp)) !== f.sha256) corrupt.push(f.rel);
  }
  return { ok: corrupt.length === 0 && missing.length === 0, legacy: false, checked: manifest.files.length, corrupt, missing };
}
function diff(base, projectId, root, cpId) {
  const manifest = loadManifest(base, projectId, cpId);
  const inCp = new Map(manifest.files.map(f => [f.rel, f]));
  const current = []; walk(root, '.', current);
  const curSet = new Set(); const added = [], changed = []; let unchanged = 0;
  for (const f of current) {
    curSet.add(f.rel);
    const old = inCp.get(f.rel);
    if (!old) { added.push(f.rel); continue; }
    if (manifest.format === 2) { if (sha256(fs.readFileSync(path.join(root, f.rel))) !== old.sha256) changed.push(f.rel); else unchanged++; }
    else if (f.size !== old.size) changed.push(f.rel); else unchanged++;
  }
  const removed = manifest.files.filter(f => !curSet.has(f.rel)).map(f => f.rel);
  return { added, removed, changed, unchanged, legacy: manifest.format !== 2 };
}
function journal(base, projectId, entry) {
  try { fs.mkdirSync(cpDir(base, projectId), { recursive: true }); fs.appendFileSync(path.join(cpDir(base, projectId), 'restore-log.jsonl'), JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n', 'utf8'); } catch (e) {}
}
function restoreLog(base, projectId) {
  try { return fs.readFileSync(path.join(cpDir(base, projectId), 'restore-log.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch (e) { return []; }
}
function materialize(base, projectId, manifest, staging) {
  fs.mkdirSync(staging, { recursive: true });
  for (const f of manifest.files) {
    const dest = resolveInside(staging, f.rel); // manifesto adulterado nao escapa da staging
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (manifest.format === 2) {
      const bp = blobPath(base, projectId, f.sha256);
      fs.copyFileSync(bp, dest);
      if (sha256(fs.readFileSync(dest)) !== f.sha256) throw new Error('Integridade falhou ao encenar: ' + f.rel);
    } else {
      fs.copyFileSync(path.join(cpDir(base, projectId), manifest.id, 'files', f.rel), dest);
    }
  }
}
function restore(base, projectId, root, cpIdRaw) {
  const cpId = safeCpId(cpIdRaw);
  const manifest = loadManifest(base, projectId, cpId);
  for (const f of manifest.files) safeRel(root, f.rel); // manifesto adulterado: nenhum rel sai do projeto
  if (manifest.format === 2) { const v = verify(base, projectId, cpId); if (!v.ok) throw new Error('Checkpoint corrompido ou incompleto — restauro recusado. Corrompidos: ' + v.corrupt.concat(v.missing).slice(0, 5).join(', ')); }
  let safety;
  try { safety = create(base, projectId, root, 'antes-de-restaurar-' + cpId); }
  catch (e) { throw new Error('Checkpoint de seguranca falhou; restauro abortado antes de tocar no projeto: ' + e.message); }
  journal(base, projectId, { event: 'start', cpId, safety: safety.id });
  const staging = path.join(cpDir(base, projectId), '.staging-' + cpId + '-' + Date.now());
  try {
    materialize(base, projectId, manifest, staging);
    const keep = new Set(manifest.files.map(f => f.rel));
    const current = []; walk(root, '.', current);
    for (const f of current) if (!keep.has(f.rel)) fs.rmSync(safeRel(root, f.rel), { force: true });
    for (const f of manifest.files) { const dest = safeRel(root, f.rel); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.copyFileSync(path.join(staging, f.rel), dest); }
    journal(base, projectId, { event: 'done', cpId, files: manifest.files.length });
    return { restored: cpId, files: manifest.files.length, safetyCheckpoint: safety.id, format: manifest.format || 1 };
  } catch (e) {
    journal(base, projectId, { event: 'failed', cpId, error: String(e.message || e).slice(0, 200), safety: safety.id });
    throw new Error('Restauro falhou a meio (' + e.message + '). O estado anterior esta no checkpoint de seguranca ' + safety.id + '.');
  } finally { try { fs.rmSync(staging, { recursive: true, force: true }); } catch (e) {} }
}
function restoreFile(base, projectId, root, cpIdRaw, rel) {
  const cpId = safeCpId(cpIdRaw);
  const manifest = loadManifest(base, projectId, cpId);
  const f = manifest.files.find(x => x.rel === String(rel));
  if (!f) throw new Error('Ficheiro nao existe neste checkpoint: ' + rel);
  if (manifest.format === 2) { const bp = blobPath(base, projectId, f.sha256); if (!fs.existsSync(bp) || sha256(fs.readFileSync(bp)) !== f.sha256) throw new Error('Blob corrompido ou em falta para ' + rel + ' — restauro recusado.'); }
  let safety;
  try { safety = create(base, projectId, root, 'antes-de-restaurar-ficheiro-' + cpId); } catch (e) { throw new Error('Checkpoint de seguranca falhou; restauro abortado: ' + e.message); }
  const dest = safeRel(root, f.rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const src = manifest.format === 2 ? blobPath(base, projectId, f.sha256) : path.join(cpDir(base, projectId), cpId, 'files', f.rel);
  fs.copyFileSync(src, dest);
  journal(base, projectId, { event: 'restore-file', cpId, rel: f.rel, safety: safety.id });
  return { restored: f.rel, safetyCheckpoint: safety.id };
}
function readFile(base, projectId, cpIdRaw, rel) {
  const cpId = safeCpId(cpIdRaw);
  const manifest = loadManifest(base, projectId, cpId);
  const f = manifest.files.find(x => x.rel === String(rel));
  if (!f) throw new Error('Ficheiro nao existe neste checkpoint: ' + rel);
  if (manifest.format === 2) { const bp = blobPath(base, projectId, f.sha256); if (!fs.existsSync(bp)) throw new Error('Blob em falta para ' + rel); const buf = fs.readFileSync(bp); if (sha256(buf) !== f.sha256) throw new Error('Blob corrompido para ' + rel + ' — leitura recusada.'); return buf.toString('utf8'); }
  return fs.readFileSync(path.join(cpDir(base, projectId), cpId, 'files', f.rel), 'utf8');
}
function gcBlobs(base, projectId) {
  const referenced = new Set();
  for (const m of list(base, projectId)) if (m.format === 2) for (const f of m.files) referenced.add(f.sha256);
  const bdir = path.join(cpDir(base, projectId), 'blobs');
  let removed = 0, bytesFreed = 0;
  if (fs.existsSync(bdir)) for (const shard of fs.readdirSync(bdir)) { const sd = path.join(bdir, shard); if (!fs.statSync(sd).isDirectory()) continue; for (const name of fs.readdirSync(sd)) { if (!referenced.has(name)) { bytesFreed += fs.statSync(path.join(sd, name)).size; fs.rmSync(path.join(sd, name), { force: true }); removed++; } } }
  return { removed, bytesFreed };
}
function remove(base, projectId, cpIdRaw) {
  const cpId = safeCpId(cpIdRaw);
  fs.rmSync(path.join(cpDir(base, projectId), cpId), { recursive: true, force: true });
  const gc = gcBlobs(base, projectId);
  return { removed: cpId, gc };
}
function dirBytes(p) { let t = 0; if (!fs.existsSync(p)) return 0; for (const e of fs.readdirSync(p, { withFileTypes: true })) { const fp = path.join(p, e.name); t += e.isDirectory() ? dirBytes(fp) : fs.statSync(fp).size; } return t; }
function prune(base, projectId, policy) {
  const keepLast = Math.max(1, Number((policy && policy.keepLast) || 30));
  const maxBytes = Math.max(0, Number((policy && policy.maxBytes) || 0));
  const all = list(base, projectId); // mais recentes primeiro
  const removedIds = [];
  let victims = all.slice(keepLast);
  for (const v of victims) { fs.rmSync(path.join(cpDir(base, projectId), v.id), { recursive: true, force: true }); removedIds.push(v.id); }
  if (maxBytes > 0) {
    let remaining = list(base, projectId);
    while (remaining.length > 1 && dirBytes(cpDir(base, projectId)) > maxBytes) { const v = remaining[remaining.length - 1]; fs.rmSync(path.join(cpDir(base, projectId), v.id), { recursive: true, force: true }); removedIds.push(v.id); remaining = list(base, projectId); }
  }
  const gc = gcBlobs(base, projectId);
  return { removedCheckpoints: removedIds, gc };
}
module.exports = { create, list, restore, restoreFile, readFile, verify, diff, remove, prune, gcBlobs, restoreLog, safeCpId };
