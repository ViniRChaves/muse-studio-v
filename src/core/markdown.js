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
  let inCode = false, codeLang = '', codeBuf = [], listType = null;
  const closeList = () => { if (listType) { out.push(listType === 'ol' ? '</ol>' : '</ul>'); listType = null; } };
  const openList = (t) => { if (listType !== t) { closeList(); out.push(t === 'ol' ? '<ol>' : '<ul>'); listType = t; } };
  const splitRow = (line) => line.replace(/\\\|/g, '\u0001').trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim().replace(/\u0001/g, '|'));
  const isSep = (line) => /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(line) && /-/.test(line);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = line.match(/^```(\w*)/);
    if (fence) {
      if (!inCode) { inCode = true; codeLang = fence[1] || ''; codeBuf = []; closeList(); }
      else { out.push('<div class="codeblock"><div class="cb-head"><span>' + esc(codeLang || 'codigo') + '</span><button class="cb-copy" type="button">copiar</button></div><pre><code>' + esc(codeBuf.join('\n')) + '</code></pre></div>'); inCode = false; }
      continue;
    }
    if (inCode) { codeBuf.push(line); continue; }
    // Tabela: linha com | seguida de separador |---|---|
    if (line.includes('|') && i + 1 < lines.length && isSep(lines[i + 1])) {
      const head = splitRow(line); const seps = splitRow(lines[i + 1]);
      if (head.length === seps.length) {
        closeList();
        const aligns = seps.map(s => { const l = s.startsWith(':'), r = s.endsWith(':'); return l && r ? 'center' : r ? 'right' : 'left'; });
        const cell = (tag, txt, idx) => '<' + tag + ' style="text-align:' + aligns[idx] + '">' + inline(txt) + '</' + tag + '>';
        let html = '<div class="md-table-wrap"><table><thead><tr>' + head.map((c, ci) => cell('th', c, ci)).join('') + '</tr></thead><tbody>';
        i += 2;
        while (i < lines.length && lines[i].includes('|') && !/^\s*$/.test(lines[i])) { const row = splitRow(lines[i]); html += '<tr>' + head.map((_, ci) => cell('td', row[ci] || '', ci)).join('') + '</tr>'; i++; }
        i--;
        out.push(html + '</tbody></table></div>');
        continue;
      }
    }
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if (h) { closeList(); out.push('<h' + h[1].length + '>' + inline(h[2]) + '</h' + h[1].length + '>'); continue; }
    const li = line.match(/^\s*[-*]\s+(.*)/);
    if (li) { openList('ul'); out.push('<li>' + inline(li[1]) + '</li>'); continue; }
    const oli = line.match(/^\s*\d+[.)]\s+(.*)/);
    if (oli) { openList('ol'); out.push('<li>' + inline(oli[1]) + '</li>'); continue; }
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
