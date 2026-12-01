'use strict';
/* QA4 (POLISH & RELIABILITY 6.2.1) — BUG-010 (layout responsivo) e
   BUG-012 (colisao de URIs de modelos Monaco). Assercoes de regressao
   sobre o codigo-fonte; a validacao funcional (tamanhos reais de
   janela via emulacao CDP) esta registada no BUG_REGISTER. */
const fs = require('fs'); const path = require('path');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const SRC = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(SRC, 'renderer', 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(SRC, 'renderer', 'style.css'), 'utf8');
// BUG-010
ok('BUG-010: existe fitPanesToViewport com limiar de 950px', app.includes("matchMedia('(max-width: 950px)')") && app.includes('function fitPanesToViewport()'));
ok('BUG-010: modo estreito alterna a classe narrow no body', app.includes("classList.toggle('narrow', narrow)"));
ok('BUG-010: centro tem minimo garantido de 300px', app.includes('const CENTER_MIN = 300'));
ok('BUG-010: paineis limitados por max-width (preferencias preservadas)', app.includes('right.style.maxWidth') && app.includes('left.style.maxWidth'));
ok('BUG-010: fit ligado a resize com debounce e a mudanca da media query', app.includes("addEventListener('resize'") && app.includes("NARROW_Q.addEventListener('change', fitPanesToViewport)"));
ok('BUG-010: applyLayout reaplica o fit depois de restaurar larguras', /function applyLayout[\s\S]{0,400}fitPanesToViewport\(\);/.test(app));
ok('BUG-010: CSS transforma a esquerda em drawer sobreposto no modo estreito', css.includes('body.narrow #left') && css.includes('position:absolute') && css.includes('body.narrow.narrow-open #left'));
ok('BUG-010: divisor esquerdo escondido no modo estreito', css.includes('body.narrow #split-left'));
ok('BUG-010: botao de recolher alterna o drawer no modo estreito', app.includes("classList.contains('narrow')") && app.includes("classList.toggle('narrow-open')"));
// BUG-012
ok('BUG-012: helper modelUriFor usa o caminho absoluto do projeto', app.includes('function modelUriFor(rel, suffix)') && app.includes('S.project.path'));
ok('BUG-012: showTabInEditor reutiliza modelo existente (getModel antes de createModel)', /getModel\(uri\) \|\| window\.__monaco\.editor\.createModel/.test(app));
ok('BUG-012: nenhum createModel usa apenas o nome relativo do arquivo', !app.includes('Uri.file(t.rel)') && !app.includes("Uri.file(t.rel + '.split')"));
ok('BUG-012: vista dividida usa o mesmo helper com sufixo', app.includes("modelUriFor(t.rel, '.split')"));
ok('BUG-012: fechar aba continua a descartar o modelo', app.includes('if (t.model) t.model.dispose();'));
console.log('\nRESULTADO QA4: ' + pass + ' PASS, ' + fail + ' FAIL');
if (fail) { console.log('FALHAS:', fails.join(' | ')); process.exit(1); }
