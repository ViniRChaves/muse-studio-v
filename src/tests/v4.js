'use strict';
/* MUSE STUDIO V — marco V4: editor, explorador, painel inferior e chat */
const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(R, 'renderer', 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(R, 'renderer', 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(R, 'renderer', 'style.css'), 'utf8');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
ok('separadores sem emoji: alfinete SVG + ponto de sujo CSS', !js.includes('\\uD83D\\uDCCC') && js.includes('tab-pin') && js.includes('dirty-dot'));
ok('cabecalho do chat sem emojis (icones SVG)', !html.includes('📁') && !html.includes('🗑') && html.includes('id="btn-sess-clear"'));
ok('favorito da sessao por classe (estrela SVG)', js.includes("classList.toggle('on', !!S.session.favorite)") && js.includes("classList.toggle('on', !!r.favorite)"));
ok('git: porcelain analisado (ramo real + mapa de alteracoes)', js.includes('function parseGitStatus') && js.includes("line.startsWith('## ')") && js.includes('S.gitMap'));
ok('git: barra de status mostra ramo e contagem; arvore decorada', js.includes("refreshGitStatus") && js.includes("' git-' + S.gitMap.get") && js.includes('gdot'));
ok('separador Problemas com painel e selo', html.includes('data-bt="problems"') && html.includes('id="bt-problems"') && html.includes('id="prob-count"'));
ok('renderProblems le marcadores reais do Monaco e salta para a linha', js.includes('function renderProblems') && js.includes('getModelMarkers') && js.includes('revealLineInCenter'));
ok('problemas alimentados pelos diagnosticos e pela barra de status', js.includes('renderProblems();') && html.includes('id="sb-problems"') && js.includes("$('#sb-problems')"));
ok('breadcrumbs existentes ligados (updateCrumbs com segmentos clicaveis)', js.includes('function updateCrumbs') && html.includes('id="crumbs"'));
ok('CSS: separadores/painel/chat por tokens (aba ativa, prob-row, msg plana)', css.includes('.ftab.on { background: var(--bg-tab-active)') && css.includes('.prob-row') && css.includes('.msg.user { background: var(--bg-hover); }') && css.includes('#btn-send { background: var(--accent)'));
console.log('\nRESULTADO V4: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
