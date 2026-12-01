'use strict';
/* MUSE STUDIO V — marco V8: correcoes da revisao independente */
const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(R, 'renderer', 'style.css'), 'utf8');
const tokens = fs.readFileSync(path.join(R, 'renderer', 'tokens.css'), 'utf8');
const exp = fs.readFileSync(path.join(R, 'core', 'exporter.js'), 'utf8');
const js = fs.readFileSync(path.join(R, 'renderer', 'app.js'), 'utf8');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
ok('OLED: bloco legado pre-V5 removido (sem paleta antiga)', !css.includes('--user-msg: #131a2e') && !css.includes('--text: #e8ecf4'));
ok('acentos: presets vivem nos tokens com especificidade sobre os temas', ['amber', 'green', 'violet', 'rose'].every(a => tokens.includes('html[data-theme][data-accent="' + a + '"]')));
ok('arvore: fonte da interface e pastas sem acento decorativo', css.includes('#tree { font-family: var(--font-ui); }') && css.includes('#tree .trow.dir { color: var(--fg);'));
ok('arvore: chips de extensao sem arco-iris', css.includes('#tree .trow .tic.js') && css.includes('#tree .trow .tic { background: transparent;'));
ok('chat: linhas completas, sem ritmo duplo, rotulos secundarios', css.includes('#chat { gap: 0; }') && css.includes('.msg.user { align-self: stretch; }') && css.includes('.msg .who { color: var(--fg-secondary); }'));
ok('chat: codigo legivel na fonte mono dos tokens', css.includes('.msg code { font: 12px var(--font-mono); }'));
ok('splash: simbolo V sem gradiente/sombra/pulso (guia de marca)', css.includes('.boot-logo { background: none; box-shadow: none; animation: none;'));
ok('hub: texto secundario por token em todos os temas', css.includes('html[data-theme] #hub-body .muted { color: var(--fg-secondary); }'));
ok('favoritos sem amarelo de aviso (semantica de cor)', css.includes('#btn-sess-fav.on, .row-fav.on, .sfav.on { color: var(--fg-strong); }'));
ok('layout flexivel sem numero magico de 91px', css.includes('#layout { flex: 1; min-height: 0; height: auto; }') && css.includes('#view-app { display: flex;'));
ok('marca: manifesto de exportacao usa a fonte unica (brand.js)', exp.includes("require('./brand')") && exp.includes('app: BRAND.title') && !exp.includes('ASCENSION'));
ok('marca: tour e notificacoes sem ASCENSION', !js.includes('ASCENSION'));
console.log('\nRESULTADO V8: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
