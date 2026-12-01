'use strict';
/* MUSE STUDIO V — marco V7: pt-BR integral, acessibilidade e contratos */
const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(R, 'renderer', 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(R, 'renderer', 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(R, 'renderer', 'style.css'), 'utf8');
const tokens = fs.readFileSync(path.join(R, 'renderer', 'tokens.css'), 'utf8');
const auto = fs.readFileSync(path.join(R, 'core', 'automation.js'), 'utf8');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const semProtegidos = js.split('\n').filter(l => !l.includes('sc-ficheiros') && !l.includes("scMatches(e, 'ficheiros')") && !l.includes("ficheiros: 'ctrl+p'") && !l.includes('ficheiro-alterado')).join('\n');
ok('pt-BR: sem Ficheiro/Guardar/Definicoes/Ecra no renderer (fora IDs protegidos)', !/\b(Ficheiro|ficheiro|Ficheiros|Guardar|guardar|Guardado|guardado)\b/.test(semProtegidos) && !/Definiç|definicoes|Ecrã|ecra\b/.test(semProtegidos + html));
ok('pt-BR: Salvar/Arquivo/Configuracoes presentes', js.includes('Salvar') && html.includes('Configurações') && js.includes('arquivo'));
ok('contrato: ID de gatilho persistido mantido (ficheiro-alterado)', auto.includes("'ficheiro-alterado'") && js.includes('value="ficheiro-alterado"') && js.includes("trig === 'ficheiro-alterado'"));
ok('contrato: ID de atalho mantido (ficheiros)', js.includes("ficheiros: 'ctrl+p'") && html.includes('id="sc-ficheiros"'));
ok('a11y: foco visivel global por token', css.includes(':focus-visible') && css.includes('outline: 2px solid var(--focus)'));
ok('a11y: movimento reduzido respeitado', css.includes('@media (prefers-reduced-motion: reduce)'));
ok('a11y: aria-labels espelhados dos titulos', js.includes("b.setAttribute('aria-label', b.title)"));
function lum(hex) { const c = hex.replace('#', ''); const f = (i) => { const v = parseInt(c.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(0) + 0.7152 * f(2) + 0.0722 * f(4); }
function ratio(a, b) { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
function tema(nome) { const m = tokens.match(new RegExp('\\[data-theme="' + nome + '"\\] \\{([^}]*)\\}')); const o = {}; if (m) for (const par of m[1].matchAll(/--([a-z-]+):\s*(#[0-9A-Fa-f]{6})/g)) o[par[1]] = par[2]; return o; }
for (const t of ['dark', 'light', 'midnight', 'oled']) { const v = tema(t); const r1 = ratio(v['fg'], v['bg-editor']); const r2 = ratio(v['fg-strong'], v['bg-editor']); console.log('  contraste ' + t + ': texto ' + r1.toFixed(2) + ' · forte ' + r2.toFixed(2)); ok('contraste WCAG texto principal >= 4.5 (' + t + ')', r1 >= 4.5 && r2 >= 4.5); }
console.log('\nRESULTADO V7: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
