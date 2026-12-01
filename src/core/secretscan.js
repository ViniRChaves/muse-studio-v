'use strict';
// Deteccao de possiveis segredos em texto (FOUNDATION Privacidade).
// Devolve apenas metadados mascarados: tipo, linha e prefixo curto — o valor
// completo nunca e incluido no resultado, em logs nem em manifestos.
const fs = require('fs');
const path = require('path');
const PATTERNS = [
  { kind: 'chave-privada', rx: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/ },
  { kind: 'token-muse', rx: /\bmgst_[A-Za-z0-9_\-]{10,}/ },
  { kind: 'token-github', rx: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}/ },
  { kind: 'chave-openai', rx: /\bsk-(?:proj-)?[A-Za-z0-9_\-]{16,}/ },
  { kind: 'chave-anthropic', rx: /\bsk-ant-[A-Za-z0-9_\-]{16,}/ },
  { kind: 'chave-aws', rx: /\bAKIA[0-9A-Z]{16}\b/ },
  { kind: 'chave-google', rx: /\bAIza[0-9A-Za-z_\-]{20,}/ },
  { kind: 'token-ngrok', rx: /\b[0-9a-zA-Z]{20,}_[0-9a-zA-Z]{20,}\b(?=.*ngrok)|\bngrok_[A-Za-z0-9]{20,}/ },
  { kind: 'jwt', rx: /\beyJ[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{5,}/ },
  { kind: 'atribuicao-suspeita', rx: /(?:api[_-]?key|secret|token|password|passwd|senha)\s*[:=]\s*(?:["'][^"'\n]{8,}["']|[A-Za-z0-9_\-\.\/+=]{12,})/i, skip: /(?:process\.env|import\.meta\.env|os\.environ|getenv)/ },
];
function mask(value) { const v = String(value || ''); return v.slice(0, 4) + '…' + '(' + v.length + ' chars)'; }
function scanText(text) {
  const findings = [];
  const lines = String(text || '').split(/\n/);
  for (let i = 0; i < lines.length; i++) {
    for (const p of PATTERNS) {
      const m = lines[i].match(p.rx);
      if (m && !(p.skip && p.skip.test(lines[i]))) findings.push({ line: i + 1, kind: p.kind, masked: mask(m[0]) });
    }
  }
  return findings;
}
const TEXT_EXT = new Set(['.js', '.ts', '.tsx', '.jsx', '.py', '.cs', '.gd', '.html', '.css', '.json', '.md', '.txt', '.yml', '.yaml', '.toml', '.sh', '.bat', '.sql', '.xml', '.env', '.ini', '.cfg', '.conf', '.properties', '.rb', '.go', '.rs', '.java', '.php', '.csv', '.log']);
const MAX_SCAN = 1024 * 1024;
function scanFile(absPath) {
  try {
    const ext = path.extname(absPath).toLowerCase();
    const st = fs.statSync(absPath);
    if (st.size > MAX_SCAN) return [];
    if (ext && !TEXT_EXT.has(ext)) return [];
    const buf = fs.readFileSync(absPath);
    if (buf.subarray(0, 8192).includes(0)) return []; // binario
    return scanText(buf.toString('utf8'));
  } catch (e) { return []; }
}
module.exports = { scanText, scanFile, PATTERNS };
