'use strict';
/* FOUNDATION F7 — UX/Design: guarda de contraste WCAG dos tokens (texto
   principal e acento-como-texto em todos os temas/acentos >= 4.5:1) e
   correcoes de alinhamento das Definicoes. */
const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(R, 'renderer', 'tokens.css'), 'utf8');
const style = fs.readFileSync(path.join(R, 'renderer', 'style.css'), 'utf8');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
function lum(hex) { const c = hex.replace('#', ''); const rgb = [0, 2, 4].map(i => parseInt(c.substr(i, 2), 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]; }
function ratio(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
function varsOf(selectorRx) { const out = {}; for (const m of css.matchAll(/([^\{]+)\{([^}]*)\}/g)) { if (selectorRx.test(m[1])) for (const v of m[2].matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) out[v[1]] = v[2]; } return out; }
const themes = {};
for (const name of ['dark', 'light', 'midnight', 'oled']) themes[name] = varsOf(new RegExp('data-theme=\\"' + name + '\\"\\]:not|data-theme=\\"' + name + '\\"\\]\\s*\\{'));
// recolha simples por bloco de tema
function themeVars(name) { const m = css.match(new RegExp('\\[data-theme="' + name + '"\\]\\s*\\{([^}]*)\\}')); const out = {}; if (m) for (const v of m[1].matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) out[v[1]] = v[2]; return out; }
function accentFor(theme, accent) {
  let val = null;
  for (const m of css.matchAll(/([^\{]+)\{([^}]*)\}/g)) {
    const sel = m[1]; const am = m[2].match(/--accent:\s*(#[0-9a-fA-F]{6})/); if (!am) continue;
    if (sel.includes('data-theme="' + theme + '"') && sel.includes('data-accent="' + accent + '"')) val = am[1];
    else if (!val && sel.includes('data-accent="' + accent + '"') && !sel.includes('data-theme="')) val = am[1];
    else if (!val && sel.includes('[data-theme][data-accent="' + accent + '"]')) val = am[1];
  }
  return val;
}
for (const name of ['dark', 'light', 'midnight', 'oled']) {
  const v = themeVars(name);
  ok('contraste fg/bg >= 7 (' + name + ': ' + ratio(v.fg, v.bg).toFixed(2) + ')', ratio(v.fg, v.bg) >= 7);
}
const accents = ['silver', 'amber', 'green', 'violet', 'rose'];
for (const tn of ['dark', 'light', 'midnight', 'oled']) {
  const bg = themeVars(tn).bg;
  for (const ac of accents) {
    if (ac === 'silver') { const base = themeVars(tn).accent; ok('acento base >= 4.5 (' + tn + ': ' + ratio(base, bg).toFixed(2) + ')', ratio(base, bg) >= 4.5); continue; }
    const val = accentFor(tn, ac);
    ok('acento ' + ac + ' >= 4.5 em ' + tn + ' (' + (val ? ratio(val, bg).toFixed(2) : 'em falta') + ')', !!val && ratio(val, bg) >= 4.5);
  }
}
ok('alinhamento: checkbox das Definicoes a esquerda', style.includes('.set-grid label:has(> input[type="checkbox"])'));
ok('foco visivel global mantido', style.includes(':focus-visible'));
console.log('\nRESULTADO F7: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
