'use strict';
// Cliente CDP minimo (RFC6455) para validar a app empacotada: avaliar JS na
// pagina e capturar ecra real. Sem dependencias.
const net = require('net'); const crypto = require('crypto');
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const m = wsUrl.match(/^ws:\/\/([^:\/]+):(\d+)(\/.*)$/);
    const sock = net.connect(Number(m[2]), m[1]);
    const key = crypto.randomBytes(16).toString('base64');
    let buf = Buffer.alloc(0); let handshaked = false; const waiters = new Map(); let seq = 0; let frag = null;
    function sendFrame(payload) { const data = Buffer.from(payload); const mask = crypto.randomBytes(4); let head; if (data.length < 126) { head = Buffer.alloc(2); head[1] = 0x80 | data.length; } else if (data.length < 65536) { head = Buffer.alloc(4); head[1] = 0x80 | 126; head.writeUInt16BE(data.length, 2); } else { head = Buffer.alloc(10); head[1] = 0x80 | 127; head.writeBigUInt64BE(BigInt(data.length), 2); } head[0] = 0x81; const masked = Buffer.alloc(data.length); for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4]; sock.write(Buffer.concat([head, mask, masked])); }
    function handleMsg(text) { let msg; try { msg = JSON.parse(text); } catch (e) { return; } if (msg.id && waiters.has(msg.id)) { const w = waiters.get(msg.id); waiters.delete(msg.id); w(msg); } }
    sock.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (!handshaked) { const idx = buf.indexOf('\r\n\r\n'); if (idx < 0) return; buf = buf.slice(idx + 4); handshaked = true; resolve(api); }
      while (buf.length >= 2) { const fin = (buf[0] & 0x80) !== 0; const op = buf[0] & 0x0F; let len = buf[1] & 0x7F; let off = 2; if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; } if (buf.length < off + len) return; const payload = buf.slice(off, off + len); buf = buf.slice(off + len); if (op === 9) continue; if (op === 1 || op === 0) { frag = frag ? Buffer.concat([frag, payload]) : payload; if (fin) { handleMsg(frag.toString('utf8')); frag = null; } } }
    });
    sock.on('error', reject);
    sock.on('connect', () => { sock.write('GET ' + m[3] + ' HTTP/1.1\r\nHost: ' + m[1] + ':' + m[2] + '\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ' + key + '\r\nSec-WebSocket-Version: 13\r\n\r\n'); });
    const api = { call(method, params) { return new Promise((res) => { const id = ++seq; waiters.set(id, res); sendFrame(JSON.stringify({ id, method, params: params || {} })); }); }, close() { try { sock.destroy(); } catch (e) {} } };
  });
}
async function evaluate(wsUrl, expr) { const c = await connect(wsUrl); const r = await c.call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); c.close(); if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result && r.result.result ? r.result.result.value : undefined; }
async function screenshot(wsUrl) { const c = await connect(wsUrl); await c.call('Page.enable'); const r = await c.call('Page.captureScreenshot', { format: 'png' }); c.close(); return Buffer.from(r.result.data, 'base64'); }
module.exports = { evaluate, screenshot };
