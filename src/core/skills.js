'use strict';
// NEXUS Skill Engine (M4): habilidades locais versionadas em diretorios
// <skills>/<id>/SKILL.md (+ scripts/ opcionais executaveis localmente).
// As instrucoes das skills ATIVAS sao incluidas no contexto das tarefas da
// Muse; os scripts correm de verdade no processo principal, com historico.
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
function parseSkillMd(content) {
  // Normalizar CRLF: um SKILL.md gravado/editado no Windows (ou checkout
  // com autocrlf) nao pode perder o manifesto — regressao detetada pela
  // CI windows-2022 (PUBLIC READY sec. 4).
  const text = String(content).replace(/\r\n/g, '\n');
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: text.trim() };
  const meta = {};
  for (const line of m[1].split('\n')) { const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/); if (kv) meta[kv[1]] = kv[2].trim(); }
  return { meta, body: m[2].trim() };
}
function listSkills(skillsDir) {
  const out = [];
  if (!fs.existsSync(skillsDir)) return out;
  for (const e of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const md = path.join(skillsDir, e.name, 'SKILL.md');
    if (!fs.existsSync(md)) continue;
    const { meta, body } = parseSkillMd(fs.readFileSync(md, 'utf8'));
    const sdir = path.join(skillsDir, e.name, 'scripts');
    const scripts = fs.existsSync(sdir) ? fs.readdirSync(sdir).filter(f => f.endsWith('.js')) : [];
    out.push({ id: e.name, name: meta.name || e.name, description: meta.description || '', version: meta.version || '0.1.0', permissions: meta.permissions || '', category: meta.category || 'geral', dependencies: (meta.dependencies || '').split(',').map(x => x.trim()).filter(Boolean), author: meta.author || 'NEXUS', body, scripts, dir: path.join(skillsDir, e.name) });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}
const SKILL_BUDGET = 10000;
function buildSkillContext(skillsDir, activeIds) {
  const all = listSkills(skillsDir);
  const parts = []; let omitted = 0;
  for (const id of activeIds || []) {
    const sk = all.find(x => x.id === id);
    if (!sk) continue;
    const block = '\n\n### Skill ativa: ' + sk.name + ' (' + sk.id + ' v' + sk.version + ')\n' + sk.body;
    if (parts.join('').length + block.length <= SKILL_BUDGET) parts.push(block); else omitted++;
  }
  return { text: parts.length ? '\n\n=== SKILLS ATIVAS ===' + parts.join('') : '', stats: { active: (activeIds || []).length, included: parts.length, omitted } };
}
function ensureSkillTables(rawDb) { rawDb.exec('CREATE TABLE IF NOT EXISTS skill_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, skill_id TEXT NOT NULL, script TEXT NOT NULL DEFAULT \'\', project_id INTEGER NOT NULL DEFAULT 0, ok INTEGER NOT NULL DEFAULT 0, summary TEXT NOT NULL DEFAULT \'\', created_at TEXT NOT NULL DEFAULT (datetime(\'now\')))'); }
function runSkillScript(skillsDir, skillId, scriptName, args, cwd, timeoutMs = 60000) {
  return new Promise((resolve) => {
    if (!/^[a-z0-9-]+$/.test(skillId) || !/^[A-Za-z0-9_.-]+\.js$/.test(scriptName)) { resolve({ ok: false, out: '', err: 'Identificador invalido.' }); return; }
    const script = path.join(skillsDir, skillId, 'scripts', scriptName);
    if (!fs.existsSync(script)) { resolve({ ok: false, out: '', err: 'Script inexistente: ' + scriptName }); return; }
    const child = spawn(process.execPath, [script].concat(args || []), { cwd, windowsHide: true, timeout: timeoutMs });
    let out = '', err = '';
    child.stdout.on('data', d => { out += d; if (out.length > 131072) out = out.slice(-131072); });
    child.stderr.on('data', d => { err += d; if (err.length > 65536) err = err.slice(-65536); });
    child.on('error', e => resolve({ ok: false, out, err: err + e.message }));
    child.on('close', code => resolve({ ok: code === 0, code, out, err }));
  });
}
function recordRun(rawDb, skillId, script, projectId, okFlag, summary) { ensureSkillTables(rawDb); rawDb.prepare('INSERT INTO skill_runs (skill_id, script, project_id, ok, summary) VALUES (?,?,?,?,?)').run(skillId, script || '', projectId || 0, okFlag ? 1 : 0, String(summary || '').slice(0, 500)); }
function listRuns(rawDb, limit = 30) { ensureSkillTables(rawDb); return rawDb.prepare('SELECT * FROM skill_runs ORDER BY id DESC LIMIT ?').all(limit); }
function installSkill(skillsDir, id, content) {
  if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(id)) throw new Error('ID invalido (minusculas, numeros e hifens).');
  const dir = path.join(skillsDir, id);
  if (fs.existsSync(dir)) throw new Error('Ja existe uma skill com esse ID.');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), String(content), 'utf8');
  return listSkills(skillsDir).find(x => x.id === id);
}
function validateSkill(skillsDir, skillId) { const all = listSkills(skillsDir); const sk = all.find(x => x.id === skillId); if (!sk) return { ok: false, problems: ['skill inexistente'] }; const problems = []; if (!sk.description) problems.push('sem descricao'); if (!sk.permissions) problems.push('sem declaracao de permissoes'); for (const dep of sk.dependencies) if (!all.some(x => x.id === dep)) problems.push('dependencia inexistente: ' + dep); return { ok: problems.length === 0, problems, skill: { id: sk.id, category: sk.category, dependencies: sk.dependencies, scripts: sk.scripts } }; }
function suggestSkills(skillsDir, taskText, limit = 4) { const words = new Set(String(taskText || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3)); const scored = listSkills(skillsDir).map(sk => { const hay = (sk.id + ' ' + sk.name + ' ' + sk.description + ' ' + sk.category).toLowerCase(); let score = 0; for (const w of words) if (hay.includes(w)) score++; return { id: sk.id, name: sk.name, category: sk.category, score }; }).filter(x => x.score > 0).sort((a, b) => b.score - a.score); return scored.slice(0, limit); }
async function testSkill(skillsDir, skillId) { const v = validateSkill(skillsDir, skillId); const sk = listSkills(skillsDir).find(x => x.id === skillId); const selftest = sk && sk.scripts.includes('selftest.js'); let run = null; if (selftest) run = await runSkillScript(skillsDir, skillId, 'selftest.js', [], sk.dir, 30000); return { manifestOk: v.ok, problems: v.problems, selftest: selftest ? { ran: true, ok: !!(run && run.ok), out: String((run && (run.out || run.err)) || '').slice(0, 400) } : { ran: false, reason: 'skill sem scripts/selftest.js — apenas o manifesto foi validado' } }; }
module.exports = { parseSkillMd, listSkills, buildSkillContext, runSkillScript, recordRun, listRuns, installSkill, SKILL_BUDGET, validateSkill, suggestSkills, testSkill };
