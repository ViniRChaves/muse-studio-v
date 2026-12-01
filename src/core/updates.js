'use strict';
/* Update Center (PUBLIC READY sec. 14): logica pura sobre a resposta da API
   de releases do GitHub. Sem rede aqui — o processo principal faz o fetch. */
function parseVersion(v) { const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(String(v || '').trim()); if (!m) return null; return { nums: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] || '' }; }
function compareVersions(a, b) { const pa = parseVersion(a), pb = parseVersion(b); if (!pa || !pb) return null; for (let i = 0; i < 3; i++) { if (pa.nums[i] !== pb.nums[i]) return pa.nums[i] > pb.nums[i] ? 1 : -1; } if (pa.pre === pb.pre) return 0; if (!pa.pre) return 1; if (!pb.pre) return -1; return pa.pre < pb.pre ? -1 : 1; }
function isNewer(latest, current) { const c = compareVersions(latest, current); return c !== null && c > 0; }
const ASSET_PATTERNS = { win32: [/^Muse-Studio-V-Windows-Setup\.exe$/], darwin: { arm64: [/^Muse-Studio-V-macOS-arm64\.dmg$/], x64: [/^Muse-Studio-V-macOS-x64\.dmg$/] }, linux: [/^Muse-Studio-V-Linux-x86_64\.AppImage$/, /^Muse-Studio-V-Linux-amd64\.deb$/, /^Muse-Studio-V-Linux-x86_64\.tar\.gz$/] };
function pickAssets(assets, platform, arch) { let pats = ASSET_PATTERNS[platform]; if (platform === 'darwin') pats = (pats && pats[arch]) || []; if (!pats) return []; const out = []; for (const p of pats) { const hit = (assets || []).find(a => p.test(a.name)); if (hit) out.push({ name: hit.name, size: hit.size, url: hit.browser_download_url }); } return out; }
function parseRelease(json) { if (!json || !json.tag_name) return null; return { tag: json.tag_name, version: String(json.tag_name).replace(/^v/, ''), name: json.name || json.tag_name, url: json.html_url, notes: String(json.body || '').slice(0, 4000), publishedAt: json.published_at || '', assets: (json.assets || []).map(a => ({ name: a.name, size: a.size, browser_download_url: a.browser_download_url })) }; }
module.exports = { parseVersion, compareVersions, isNewer, pickAssets, parseRelease };
