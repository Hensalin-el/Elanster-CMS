/* scan-page.mjs
   Inventories image/vector URLs on a page YOU OWN or have permission to copy.
   It does not download anything. Output is a manifest for import-assets.mjs.

   Usage:
     node website/tools/scan-page.mjs https://my-own-site.com
     node website/tools/scan-page.mjs https://my-own-site.com --out website/data/assets.from-page.json
     node website/tools/scan-page.mjs https://my-own-site.com --allow-host cdn.my-own-site.com

   Safety:
   - Blocks known template hosts.
   - Only keeps assets on the page's own host by default (add --allow-host for your CDN).
   - Writes license: "UNKNOWN" so the importer will refuse until you set it.
*/
import fs from 'node:fs';
import path from 'node:path';

const pageUrl = process.argv[2];
if (!pageUrl || !/^https?:\/\//i.test(pageUrl)) {
  console.error('Usage: node website/tools/scan-page.mjs https://your-site.com [--out file] [--allow-host host]');
  process.exit(1);
}

const outPath = (() => {
  const i = process.argv.indexOf('--out');
  return i > -1 ? process.argv[i + 1] : 'website/data/assets.from-page.json';
})();

const allowedHosts = [];
for (let i = 0; i < process.argv.length; i++) {
  if (process.argv[i] === '--allow-host' && process.argv[i + 1]) allowedHosts.push(process.argv[i + 1].toLowerCase());
}

const BLOCKED = ['framerusercontent.com', 'framer.com', 'framer.ai', 'plat-form.framer.ai'];
const page = new URL(pageUrl);
if (BLOCKED.some(h => page.hostname === h || page.hostname.endsWith('.' + h))) {
  console.error('Refused: this looks like the paid template host. Use assets you own or licence.');
  process.exit(2);
}

const res = await fetch(page, { redirect: 'follow' });
if (!res.ok) {
  console.error('Failed to fetch page: HTTP ' + res.status);
  process.exit(1);
}
const html = await res.text();

const found = new Map();
function add(raw, alt = '') {
  if (!raw) return;
  let u;
  try { u = new URL(raw.trim(), page); } catch { return; }
  if (!/^https?:$/.test(u.protocol)) return;
  u.hash = '';
  const host = u.hostname.toLowerCase();
  const hostOk = host === page.hostname || host.endsWith('.' + page.hostname) || allowedHosts.includes(host);
  if (!hostOk) return;
  if (BLOCKED.some(h => host === h || host.endsWith('.' + h))) return;
  if (!found.has(u.href)) found.set(u.href, { url: u.href, host, alt });
}

function pickFromSrcset(srcset) {
  if (!srcset) return '';
  const parts = srcset.split(',').map(s => s.trim().split(/\s+/)[0]).filter(Boolean);
  return parts[parts.length - 1] || '';
}

for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
  const tag = m[0];
  const src = (tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i) || [])[1];
  const srcset = (tag.match(/\bsrcset\s*=\s*["']([^"']+)["']/i) || [])[1];
  const alt = (tag.match(/\balt\s*=\s*["']([^"']*)["']/i) || [])[1] || '';
  add(src || pickFromSrcset(srcset), alt);
}

for (const m of html.matchAll(/<(?:source|video)\b[^>]*>/gi)) {
  const tag = m[0];
  add((tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i) || [])[1]);
  add((tag.match(/\bposter\s*=\s*["']([^"']+)["']/i) || [])[1]);
}

for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
  const tag = m[0];
  if (!/rel\s*=\s*["'][^"']*(?:icon|preload)[^"']*["']/i.test(tag)) continue;
  add((tag.match(/\bhref\s*=\s*["']([^"']+)["']/i) || [])[1]);
}

for (const m of html.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)) add(m[1]);
for (const m of html.matchAll(/style\s*=\s*["'][^"']*background[^"']*["']/gi)) {
  for (const u of m[0].matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)) add(u[1]);
}

const assets = [...found.values()].map((a, i) => {
  let file = 'asset-' + (i + 1);
  try {
    const base = path.basename(new URL(a.url).pathname) || file;
    file = base.replace(/[^a-zA-Z0-9._-]/g, '-');
  } catch { /* keep fallback */ }
  return {
    url: a.url,
    file,
    license: 'UNKNOWN',
    credit: '',
    alt: a.alt,
    host: a.host
  };
});

const manifest = {
  confirm: '',
  sourcePage: page.href,
  note: 'Review every asset. Set license to owned/licensed/cc0/public-domain/unsplash/pexels/pixabay. UNKNOWN is refused by import-assets.mjs.',
  assets
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2));
console.log('Scanned', page.href);
console.log('Found', assets.length, 'same-origin assets');
console.log('Wrote', outPath);
console.log('Next: set each licence, then run import-assets.mjs --free-only (free assets) or without it (owned/licensed).');
