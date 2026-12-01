'use strict';
/* MUSE STUDIO V — marco V6: centrais de ferramentas no Design System */
const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(R, 'renderer', 'style.css'), 'utf8');
const html = fs.readFileSync(path.join(R, 'renderer', 'index.html'), 'utf8');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const v6 = css.slice(css.indexOf('V6 — Centrais'));
ok('caixas das centrais por tokens (hub/modal/tour)', v6.includes('.hub-box, .modal-box, .tour-card { background: var(--bg-panel)'));
ok('cabecalho das centrais normalizado', v6.includes('.hub-head {') && v6.includes('min-height: 46px'));
ok('separadores das centrais em estilo painel (acento)', v6.includes('.hub-tabs button.on') && v6.includes('border-bottom-color: var(--accent)'));
ok('controlos das centrais por tokens (botoes/campos)', v6.includes('.hub-body button') && v6.includes('background: var(--bg-input)'));
ok('botao primario em acento e perigo distinto', v6.includes('button.primary') && v6.includes('background: var(--accent)') && v6.includes('button.danger'));
ok('tabelas compactas com divisorias', v6.includes('.hub-body td') && v6.includes('border-bottom: 1px solid var(--border-subtle)'));
ok('cartas das centrais planas (sem sombra)', v6.includes('.hub-card, .tour-card') && v6.includes('box-shadow: none'));
ok('titulos de seccao das centrais normalizados', v6.includes('.hub-body h3') && v6.includes('text-transform: uppercase'));
ok('toasts por tokens', v6.includes('#toasts .toast') && v6.includes('border-left: 3px solid var(--accent)'));
ok('centrais presentes no markup (hub, xcenter, tarefas, criador, diagnostico, time machine)', ['id="hub"', 'id="xcenter"', 'id="taskcenter"', 'id="creator"', 'id="diagcenter"', 'id="timemachine"'].every(x => html.includes(x)));
ok('token --radius-l definido (regressao: raio das caixas resolvia para 0)', fs.readFileSync(path.join(R, 'renderer', 'tokens.css'), 'utf8').includes('--radius-l: 8px'));
console.log('\nRESULTADO V6: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
