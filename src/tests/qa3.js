'use strict';
/* QA3 (POLISH & RELIABILITY 6.2.1) — BUG-008 (rascunhos), BUG-006
   (Markdown: tabelas, listas ordenadas, seguranca XSS), BUG-002/003. */
const fs = require('fs'); const path = require('path');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const SRC = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(SRC, 'renderer', 'app.js'), 'utf8');
const sendStart = app.indexOf('async function sendChat()');
const sendBody = app.slice(sendStart, sendStart + 2400);
ok('BUG-008: guarda anti-duplicacao no envio', app.includes('let chatSending = false') && sendBody.includes('if (chatSending) return'));
ok('BUG-008: compositor so e limpo depois do registo duravel', sendBody.indexOf('chatSend(') >= 0 && sendBody.indexOf("$('#chat-in').value = ''") > sendBody.indexOf('chatSend('));
ok('BUG-008: rascunho limpo por comparacao com o texto enviado', sendBody.includes("settingsGet('draft:'") && sendBody.includes('d.trim() === text'));
ok('BUG-008: falha de envio nao limpa o compositor (sem limpeza no catch)', !/catch \(e\) \{[^}]*chat-in[^}]*\}/.test(sendBody));
const { renderMarkdown } = require(path.join(SRC, 'core', 'markdown.js'));
const tbl = renderMarkdown('| Nome | Valor |\n|:-----|------:|\n| alfa | 1 |\n| beta | 2 |');
ok('BUG-006: tabela renderiza thead/tbody', tbl.includes('<table>') && tbl.includes('<thead>') && tbl.includes('<tbody>'));
ok('BUG-006: alinhamentos da tabela aplicados', tbl.includes('text-align:left') && tbl.includes('text-align:right'));
ok('BUG-006: celulas da tabela com conteudo', tbl.includes('>alfa</td>') && tbl.includes('>2</td>'));
ok('BUG-006: tabela dentro de wrapper com scroll horizontal', tbl.includes('md-table-wrap'));
const ol = renderMarkdown('1. um\n2. dois\n3. tres');
ok('BUG-006: lista ordenada renderiza <ol>', ol.includes('<ol>') && ol.includes('<li>dois</li>') && ol.includes('</ol>'));
const mix = renderMarkdown('- a\n1. b');
ok('BUG-006: alternar ul->ol fecha a lista anterior', mix.includes('</ul>') && mix.indexOf('</ul>') < mix.indexOf('<ol>'));
const ul = renderMarkdown('- x\n- y');
ok('BUG-006: lista simples continua a funcionar', ul.includes('<ul>') && ul.includes('<li>x</li>'));
// Seguranca do renderizador (Addendum 3 sec.4): nada disto pode gerar HTML ativo
const x1 = renderMarkdown('<script>alert(1)</' + 'script>');
ok('XSS: <script> escapado', !x1.includes('<script>') && x1.includes('&lt;script&gt;'));
const x2 = renderMarkdown('<img src=x onerror=alert(1)>');
ok('XSS: <img onerror> escapado', !x2.includes('<img') && x2.includes('&lt;img'));
const x3 = renderMarkdown('[clica](javascript:alert(1))');
ok('XSS: link javascript: nao vira ancora', !x3.includes('<a ') && !x3.includes('href="javascript:'));
const x4 = renderMarkdown('[clica](data:text/html;base64,PHNjcmlwdD4=)');
ok('XSS: link data: nao vira ancora', !x4.includes('<a '));
const x5 = renderMarkdown('[a](https://exemplo.com" onclick="alert(1))');
ok('XSS: aspas no URL nao quebram o atributo href', !x5.includes('onclick="'));
const x6 = renderMarkdown('| A |\n|---|\n| <b>negrito</b> |');
ok('XSS: HTML dentro de celula de tabela escapado', x6.includes('&lt;b&gt;') && !x6.includes('<td style="text-align:left"><b>'));
const x7 = renderMarkdown('```\n</' + 'script><script>alert(1)</' + 'script>\n```');
ok('XSS: bloco de codigo escapa HTML', !x7.includes('<script>alert'));
const lk = renderMarkdown('[ok](https://exemplo.com/pagina)');
ok('links https validos continuam a funcionar', lk.includes('<a href="https://exemplo.com/pagina"'));
ok('BUG-002: modais de restauro avisam da remocao de arquivos posteriores', (app.match(/arquivos criados depois do checkpoint serao removidos/g) || []).length >= 3);
const tpl = require(path.join(SRC, 'core', 'templates.js'));
ok('BUG-003: sanitizeName continua a substituir invalidos', tpl.sanitizeName('bad/name*?') === 'bad-name--');
const os = require('os');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa3-'));
const made = tpl.createFromTemplate(tmpDir, 'bad/name*?', 'vazio', {});
ok('BUG-003: createFromTemplate reporta o nome original ajustado', made.sanitizedFrom === 'bad/name*?' && made.name === 'bad-name--');
const made2 = tpl.createFromTemplate(tmpDir, 'nome limpo', 'vazio', {});
ok('BUG-003: nome valido nao gera aviso', made2.sanitizedFrom === null);
console.log('\nRESULTADO QA3: ' + pass + ' PASS, ' + fail + ' FAIL');
if (fail) { console.log('FALHAS:', fails.join(' | ')); process.exit(1); }
