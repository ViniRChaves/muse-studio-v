'use strict';
/* QA5 (POLISH & RELIABILITY 6.2.1) — auditoria de vazamentos (sec.5):
   BUG-013 modelos Monaco acumulados ao alternar projetos + aliasing
   da vista dividida; BUG-014 timer da animacao de sprites. */
const fs = require('fs'); const path = require('path');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const SRC = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(SRC, 'renderer', 'app.js'), 'utf8');
ok('BUG-013: existe disposeAllTabModels a descartar model e splitModel', app.includes('function disposeAllTabModels()') && app.includes("['model', 'splitModel']"));
ok('BUG-013: openProject descarta modelos antes de limpar as abas', /disposeAllTabModels\(\); S\.project = p; S\.tabs = \[\]/.test(app));
ok('BUG-013: goHome descarta modelos antes de limpar as abas', /disposeAllTabModels\(\); S\.project = null;/.test(app));
ok('BUG-013: vista dividida usa splitModel proprio (sem aliasing)', app.includes('t.splitModel = window.__monaco.editor.getModel(uri)') && app.includes('window.__ed2.setModel(t.splitModel)'));
ok('BUG-013: split-save le o splitModel', app.includes('t.content = t.splitModel.getValue()'));
ok('BUG-013: closeTab descarta model e splitModel', app.includes('if (t.model) t.model.dispose(); if (t.splitModel) t.splitModel.dispose();'));
ok('BUG-015: split-save sincroniza o modelo principal (saveTab le t.model)', app.includes('if (t.model && t.model.getValue() !== t.content) t.model.setValue(t.content)'));
ok('BUG-014: timer de sprite e variavel de modulo', app.includes('let spriteTimer = null;'));
ok('BUG-014: showAsset para a animacao anterior', /function showAsset[\s\S]{0,160}clearInterval\(spriteTimer\)/.test(app));
ok('BUG-014: nenhum setInterval local de sprite sobrevive', !app.includes('timer = setInterval'));
console.log('\nRESULTADO QA5: ' + pass + ' PASS, ' + fail + ' FAIL');
if (fail) { console.log('FALHAS:', fails.join(' | ')); process.exit(1); }
