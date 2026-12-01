'use strict';
// MUSE STUDIO 5.0 (A7): Extension Manager + Skill Factory.
// Extensoes sao pacotes de skills (pasta com SKILL.md e scripts opcionais)
// instalaveis a partir de ZIP, exportaveis, removiveis e criaveis na app.
// Instalacao de ZIP: extracao em memoria com CRC verificado (core/zip),
// SKILL.md obrigatorio na raiz ou num unico nivel, id saneado, sem
// sobrescrever existentes e sem caminhos que escapem da pasta da skill.
const fs = require('fs');
const path = require('path');
const zip = require('./zip');
const skills = require('./skills');
function sanitizeId(raw) { const id = String(raw || '').toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 60); if (!id) throw new Error('Id de skill invalido.'); return id; }
function skillSize(dir) { let total = 0; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { try { total += fs.statSync(p).size; } catch (err) {} } } }; if (fs.existsSync(dir)) walk(dir); return total; }
function installZip(skillsDir, base64) {
  const buf = Buffer.from(String(base64 || ''), 'base64');
  if (!buf.length || buf.length > 25 * 1024 * 1024) throw new Error('ZIP vazio ou demasiado grande (max 25 MB).');
  const files = zip.extractZip(buf);
  const names = Object.keys(files);
  const mdName = names.find(n => /(^|\/)SKILL\.md$/i.test(n));
  if (!mdName) throw new Error('O ZIP nao contem um SKILL.md.');
  const prefix = mdName.slice(0, mdName.length - 'SKILL.md'.length);
  const { meta } = skills.parseSkillMd(files[mdName].toString('utf8'));
  const id = sanitizeId(meta.name || prefix.replace(/\/$/, '').split('/').pop() || 'skill');
  const dest = path.join(skillsDir, id);
  if (fs.existsSync(dest)) throw new Error('Ja existe uma skill com o id "' + id + '" — remove-a primeiro ou muda o nome no SKILL.md.');
  fs.mkdirSync(dest, { recursive: true });
  let count = 0;
  for (const name of names) {
    if (!name.startsWith(prefix) || name.endsWith('/')) continue;
    const rel = name.slice(prefix.length);
    if (!rel || rel.includes('..')) continue;
    const target = path.join(dest, rel);
    if (!target.startsWith(dest)) continue;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, files[name]); count++;
  }
  const validation = skills.validateSkill(skillsDir, id);
  return { id, files: count, validation };
}
function createSkill(skillsDir, data) {
  const id = sanitizeId(data.id || data.name);
  const dest = path.join(skillsDir, id);
  if (fs.existsSync(dest)) throw new Error('Ja existe uma skill com o id "' + id + '".');
  const fm = ['---', 'name: ' + String(data.name || id), 'description: ' + String(data.description || ''), 'version: ' + String(data.version || '0.1.0'), 'category: ' + String(data.category || 'geral'), 'permissions: ' + String(data.permissions || 'nenhumas'), 'author: ' + String(data.author || 'Skill Factory'), '---', ''].join('\n');
  fs.mkdirSync(dest, { recursive: true });
  fs.writeFileSync(path.join(dest, 'SKILL.md'), fm + String(data.body || '# ' + (data.name || id) + '\n\nDescreve aqui as instrucoes da skill.'));
  if (data.scriptName && data.scriptContent) { const sn = path.basename(String(data.scriptName)).replace(/[^A-Za-z0-9_.-]/g, ''); if (sn) { fs.mkdirSync(path.join(dest, 'scripts'), { recursive: true }); fs.writeFileSync(path.join(dest, 'scripts', sn.endsWith('.js') ? sn : sn + '.js'), String(data.scriptContent)); } }
  return { id, validation: skills.validateSkill(skillsDir, id) };
}
function exportSkill(skillsDir, id, outDir) {
  const sk = skills.listSkills(skillsDir).find(x => x.id === id);
  if (!sk) throw new Error('Skill nao encontrada: ' + id);
  const entries = [];
  const walk = (d, base) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); const rel = base ? base + '/' + e.name : e.name; if (e.isDirectory()) walk(p, rel); else entries.push({ name: id + '/' + rel, data: fs.readFileSync(p) }); } };
  walk(sk.dir, '');
  const buf = zip.createZip(entries);
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, id + '.skill.zip');
  fs.writeFileSync(out, buf);
  return { path: out, bytes: buf.length, files: entries.length };
}
module.exports = { sanitizeId, skillSize, installZip, createSkill, exportSkill };
