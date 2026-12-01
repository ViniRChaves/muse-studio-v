'use strict';
// Diff linha-a-linha (LCS) para a vista lado a lado: linhas iguais, removidas
// (so no original) e adicionadas (so no novo), com numeros de linha.
function diffLines(aText, bText) {
  const a = String(aText || '').split(/\n/);
  const b = String(bText || '').split(/\n/);
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const rows = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { rows.push({ type: 'same', a: i + 1, b: j + 1, text: a[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { rows.push({ type: 'del', a: i + 1, b: null, text: a[i] }); i++; }
    else { rows.push({ type: 'add', a: null, b: j + 1, text: b[j] }); j++; }
  }
  while (i < n) { rows.push({ type: 'del', a: i + 1, b: null, text: a[i] }); i++; }
  while (j < m) { rows.push({ type: 'add', a: null, b: j + 1, text: b[j] }); j++; }
  return rows;
}
module.exports = { diffLines };
