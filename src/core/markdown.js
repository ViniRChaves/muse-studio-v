'use strict';
// Renderizador Markdown SEGURO e minimo: escapa TODO o HTML primeiro; so gera
// tags proprias. Suporta blocos de codigo, codigo inline, negrito, italico,
// titulos, listas, citacoes e links http(s).
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function inline(s) {
  let t = esc(s);
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  t = t.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  return t;
}
function renderMarkdown(src) {
  const lines = String(src || '').split(/\n/);
  const out = [];
  let inCode = false, codeLang = '', codeBuf = [], inList = false;
  const closeList = () => { if (inList) { out.push('</ul>'); inList = false; } };
  for (const line of lines) {
    const fence = line.match(/^```(\w*)/);
    if (fence) {
      if (!inCode) { inCode = true; codeLang = fence[1] || ''; codeBuf = []; closeList(); }
      else { out.push('<div class="codeblock"><div class="cb-head"><span>' + esc(codeLang || 'codigo') + '</span><button class="cb-copy" type="button">copiar</button></div><pre><code>' + esc(codeBuf.join('\n')) + '</code></pre></div>'); inCode = false; }
      continue;
    }
    if (inCode) { codeBuf.push(line); continue; }
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if (h) { closeList(); out.push('<h' + h[1].length + '>' + inline(h[2]) + '</h' + h[1].length + '>'); continue; }
    const li = line.match(/^\s*[-*]\s+(.*)/);
    if (li) { if (!inList) { out.push('<ul>'); inList = true; } out.push('<li>' + inline(li[1]) + '</li>'); continue; }
    closeList();
    if (/^>\s?/.test(line)) { out.push('<blockquote>' + inline(line.replace(/^>\s?/, '')) + '</blockquote>'); continue; }
    if (/^\s*$/.test(line)) { out.push(''); continue; }
    out.push('<p>' + inline(line) + '</p>');
  }
  if (inCode) out.push('<pre><code>' + esc(codeBuf.join('\n')) + '</code></pre>');
  closeList();
  return out.join('\n');
}
module.exports = { renderMarkdown, esc };
