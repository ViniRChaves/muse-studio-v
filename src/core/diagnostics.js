'use strict';
// NEXUS 4.1 — Diagnosticos e formatacao (N6), honestos e deterministicos.
// JS/TS: compilacao com vm.Script (NAO executa) apanha erros de sintaxe com
// linha. JSON: JSON.parse com posicao convertida em linha/coluna. Outros
// tipos: sem diagnosticos (declarado). Formatacao: JSON bonito; reindentacao
// por chavetas para linguagens de chavetas; espacos finais removidos.
const vm = require('vm');
function lineCol(text, pos) { const up = String(text).slice(0, pos); const lines = up.split('\n'); return { line: lines.length, col: lines[lines.length - 1].length + 1 }; }
function diagnose(rel, content) {
  const ext = String(rel || '').split('.').pop().toLowerCase();
  const out = [];
  if (['js', 'mjs', 'cjs', 'jsx'].includes(ext)) {
    try { new vm.Script(String(content), { filename: rel }); } catch (e) {
      const m = String(e.stack || e.message).match(/:(\d+)\n/) || String(e.message).match(/line (\d+)/);
      out.push({ line: m ? Number(m[1]) : 1, col: 1, severity: 'erro', message: String(e.message).split('\n')[0], source: 'sintaxe JS (vm)' });
    }
  } else if (ext === 'json') {
    try { JSON.parse(String(content)); } catch (e) { const pm = String(e.message).match(/position (\d+)/); let lc = pm ? lineCol(content, Number(pm[1])) : null; if (!lc) { const tm = String(e.message).match(/Unexpected token '(.{1,3})'/); if (tm) { const idx = String(content).lastIndexOf(tm[1]); if (idx >= 0) lc = lineCol(content, idx); } } if (!lc) lc = { line: 1, col: 1 }; out.push({ line: lc.line, col: lc.col, severity: 'erro', message: String(e.message), source: 'JSON' }); }
  }
  return out;
}
function formatContent(rel, content) {
  const ext = String(rel || '').split('.').pop().toLowerCase();
  const s = String(content);
  if (ext === 'json') { try { return { text: JSON.stringify(JSON.parse(s), null, 2) + '\n', formatter: 'JSON' }; } catch (e) { return { text: s, formatter: null, error: 'JSON invalido: ' + e.message }; } }
  if (['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'css'].includes(ext)) return { text: reindentBraces(s), formatter: 'reindentacao por chavetas (basica)' };
  return { text: s.replace(/[ \t]+$/gm, '').replace(/\n*$/, '\n'), formatter: 'espacos finais' };
}
function reindentBraces(s) {
  const lines = String(s).split('\n'); let depth = 0; const out = [];
  for (const raw of lines) { const t = raw.trim(); if (!t) { out.push(''); continue; } const dedent = /^[}\])]/.test(t) ? 1 : 0; const d = Math.max(0, depth - dedent); out.push('  '.repeat(d) + t); const opens = (t.match(/[{[(]/g) || []).length; const closes = (t.match(/[}\])]/g) || []).length; depth = Math.max(0, depth + opens - closes); }
  return out.join('\n').replace(/\n*$/, '\n');
}
module.exports = { diagnose, formatContent, reindentBraces };
