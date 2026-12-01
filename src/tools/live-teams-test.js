'use strict';
// Cenario C (aceitacao M8): duas sessoes Muse REAIS e independentes via ponte
// oficial, em paralelo, com respostas distintas registadas em ficheiro.
const fs = require('fs');
const { createBridgeClient } = require('../core/bridge');
const bridge = createBridgeClient(process.env.MUSE_BRIDGE_DIR || require('path').join(require('os').homedir(), 'Desktop', 'Desktop', 'MUSE-STUDIO', 'bridge'));
const out = { startedAt: new Date().toISOString(), tasks: [] };
const t1 = bridge.sendTask({ projectKey: 'nexus-accept-c-a', prompt: 'Responde apenas com a palavra: ALFA', context: '', timeoutSec: 280 });
const t2 = bridge.sendTask({ projectKey: 'nexus-accept-c-b', prompt: 'Responde apenas com a palavra: BETA', context: '', timeoutSec: 280 });
out.tasks.push({ key: 'nexus-accept-c-a', id: t1.id }, { key: 'nexus-accept-c-b', id: t2.id });
fs.writeFileSync('/tmp/nexus-live-c.json', JSON.stringify(out, null, 2));
const deadline = Date.now() + 300000;
const timer = setInterval(() => {
  let done = true;
  for (const t of out.tasks) { if (!t.reply) { const r = bridge.getReply(t.id); if (r) { t.reply = r.ok ? r.reply : ('ERRO: ' + (r.error || '')); t.ok = !!r.ok; } else done = false; } }
  fs.writeFileSync('/tmp/nexus-live-c.json', JSON.stringify(out, null, 2));
  if (done || Date.now() > deadline) { out.finishedAt = new Date().toISOString(); out.complete = done; fs.writeFileSync('/tmp/nexus-live-c.json', JSON.stringify(out, null, 2)); clearInterval(timer); process.exit(0); }
}, 4000);
