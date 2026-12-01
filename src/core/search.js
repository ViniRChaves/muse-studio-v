'use strict';
const fs = require('fs');
const path = require('path');
const SKIP = new Set(['node_modules', '.git', 'dist']);
function searchInFiles(root, query, limit = 200) {
  const out = [];
  const q = String(query || '');
  if (!q) return out;
  function walk(rel) {
    if (out.length >= limit) return;
    let entries; try { entries = fs.readdirSync(path.join(root, rel), { withFileTypes: true }); } catch (e) { return; }
    for (const e of entries) {
      if (out.length >= limit) return;
      if (SKIP.has(e.name)) continue;
      const r = path.join(rel, e.name);
      if (e.isDirectory()) walk(r);
      else if (e.isFile()) {
        const abs = path.join(root, r);
        let st; try { st = fs.statSync(abs); } catch (err) { continue; }
        if (st.size > 1048576) continue;
        let text; try { const b = fs.readFileSync(abs); if (b.includes(0)) continue; text = b.toString('utf8'); } catch (err) { continue; }
        const lines = text.split(/\n/);
        for (let i = 0; i < lines.length; i++) if (lines[i].includes(q)) { out.push({ rel: r, line: i + 1, text: lines[i].trim().slice(0, 200) }); if (out.length >= limit) return; }
      }
    }
  }
  walk('.');
  return out;
}
module.exports = { searchInFiles };
