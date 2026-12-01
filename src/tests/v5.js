'use strict';
/* MUSE STUDIO V — marco V5: 5 temas, definicoes e personalizacao de layout */
const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(R, 'renderer', 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(R, 'renderer', 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(R, 'renderer', 'style.css'), 'utf8');
const tokens = fs.readFileSync(path.join(R, 'renderer', 'tokens.css'), 'utf8');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
ok('5 temas oferecidos nas definicoes', ['Studio Dark', 'Studio Light', 'Studio Midnight', 'Studio OLED', 'Studio Custom'].every(t => html.includes(t)));
ok('paleta legada alinhada a identidade (grafite/Studio Blue nos 5 temas)', css.includes('--bg: #181818') && css.includes('--accent: #6899ED') && css.includes('html[data-theme="midnight"]') && css.includes('html[data-theme="oled"]') && css.includes('html[data-theme="custom"]'));
ok('tokens com os 5 temas completos', ['dark', 'light', 'midnight', 'oled'].every(t => tokens.includes('[data-theme="' + t + '"]')));
ok('Monaco com temas midnight/oled e mapa unico', js.includes("'muse-midnight'") && js.includes("'muse-oled'") && js.includes('MONACO_THEMES'));
ok('ciclo do botao de tema percorre os 5', js.includes("['dark', 'light', 'midnight', 'oled', 'custom']"));
ok('tema Custom: cor personalizada aplicada via variavel', js.includes('accent_hex') && html.includes('id="set-accent-hex"') && js.includes("setProperty('--accent', SET.accent_hex)"));
ok('escala da interface, densidade e posicao do chat (definicoes reais)', html.includes('id="set-uiscale"') && html.includes('id="set-density"') && html.includes('id="set-chatside"') && js.includes('document.body.style.zoom') && js.includes('density-compact') && js.includes('chat-left'));
ok('definicoes com navegacao por categorias ligada a fieldsets', html.includes('class="set-nav"') && (html.match(/data-scat=/g) || []).length >= 14 && js.includes("$$('.set-nav button')"));
ok('pesquisa de definicoes repoe a vista Todas', js.includes("x.dataset.scat === 'todas'"));
ok('CSS: grelha das definicoes e regras de densidade/chat a esquerda', css.includes('.set-body { display: grid') && css.includes('body.density-compact .trow') && css.includes('body.chat-left #layout #right'));
console.log('\nRESULTADO V5: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
