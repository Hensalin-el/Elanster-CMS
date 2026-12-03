/* import-assets.mjs
   Safe asset pipeline for YOUR OWN or LICENSED images/vectors.

   It will NOT import assets from a site you do not own or license.
   Every asset must declare a license. Unknown licenses are refused.

   Usage:
     node website/tools/import-assets.mjs website/data/assets.json
     node website/tools/import-assets.mjs website/data/assets.json --dry-run
     node website/tools/import-assets.mjs website/data/assets.json --free-only

   Manifest shape (see website/data/assets.example.json):
   {
     "confirm": "I own or have a licence for every asset in this list",
     "assets": [
       { "url": "https://...", "file": "hero.jpg", "license": "owned", "credit": "My company" },
       { "url": "https://...", "file": "stars.svg", "license": "cc0", "credit": "Public domain" }
     ]
   }
*/
import fs from 'node:fs';
import path from 'node:path';

const manifestPath = process.argv[2] || 'website/data/assets.json';
const dryRun = process.argv.includes('--dry-run');
const freeOnly = process.argv.includes('--free-only');
const outDir = process.env.ASSET_OUT_DIR || path.join('website', 'images', 'imported');
const creditsPath = path.join('website', 'data', 'asset-credits.json');
const MAX_BYTES = 15 * 1024 * 1024;

const ALLOWED = new Set(['owned', 'licensed', 'cc0', 'public-domain', 'unsplash', 'pexels', 'pixabay']);
const FREE_LICENSES = new Set(['cc0', 'public-domain', 'unsplash', 'pexels', 'pixabay']);
const FREE_DOMAINS = [
  'images.unsplash.com', 'unsplash.com',
  'images.pexels.com', 'pexels.com',
  'cdn.pixabay.com', 'pixabay.com',
  'upload.wikimedia.org',
  'images-assets.nasa.gov', 'science.nasa.gov', 'www.nasa.gov'
];

if (!fs.existsSync(manifestPath)) {
  console.error('Missing manifest:', manifestPath);
  console.error('Copy website/data/assets.example.json and fill it in.');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (!String(manifest.confirm || '').toLowerCase().includes('own') && !String(manifest.confirm || '').toLowerCase().includes('licen')) {
  console.error('Refused: manifest.confirm must state that you own or licence every asset.');
  process.exit(1);
}
if (!Array.isArray(manifest.assets) || !manifest.assets.length) {
  console.error('No assets listed.');
  process.exit(1);
}

function safeName(name) {
  const base = path.basename(String(name || 'asset'));
  return base.replace(/[^a-zA-Z0-9._-]/g, '-');
}

function extFor(contentType, url, name) {
  const byName = path.extname(name).toLowerCase();
  if (byName) return byName;
  const map = {
    'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
    'image/svg+xml': '.svg', 'image/gif': '.gif', 'image/avif': '.avif'
  };
  return map[(contentType || '').split(';')[0].trim()] || path.extname(new URL(url).pathname) || '.bin';
}

const credits = [];
let ok = 0, skipped = 0, refused = 0;

for (const a of manifest.assets) {
  const license = String(a.license || '').toLowerCase();
  if (!ALLOWED.has(license)) {
    console.error('REFUSED (unknown license "' + (a.license || '') + '"):', a.url);
    refused++;
    continue;
  }
  let url;
  try { url = new URL(a.url); } catch { console.error('REFUSED (bad URL):', a.url); refused++; continue; }
  if (!/^https?:$/.test(url.protocol)) {
    console.error('REFUSED (only http/https):', a.url);
    refused++;
    continue;
  }
  if (freeOnly) {
    const host = url.hostname.toLowerCase();
    const domainOk = FREE_DOMAINS.some(d => host === d || host.endsWith('.' + d));
    if (!domainOk) {
      console.error('REFUSED (not a free-source domain):', url.href);
      refused++;
      continue;
    }
    if (!FREE_LICENSES.has(license)) {
      console.error('REFUSED (license "' + license + '" is not free-source):', url.href);
      refused++;
      continue;
    }
  }
  if (dryRun) {
    console.log('OK (dry-run)', license, '->', safeName(a.file || url.pathname), url.href);
    ok++;
    continue;
  }

  try {
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const type = res.headers.get('content-type') || '';
    if (!/^image\//i.test(type) && !/svg/i.test(type)) throw new Error('not an image: ' + type);
    const len = Number(res.headers.get('content-length') || 0);
    if (len > MAX_BYTES) throw new Error('too large: ' + len);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) throw new Error('too large after download');
    const name = safeName(a.file || ('asset' + extFor(type, url.href, '')));
    fs.mkdirSync(outDir, { recursive: true });
    const dest = path.join(outDir, name);
    fs.writeFileSync(dest, buf);
    credits.push({ file: path.join(outDir, name), url: url.href, license, credit: a.credit || '', bytes: buf.length });
    console.log('Imported', dest, '(' + buf.length + ' bytes)');
    ok++;
  } catch (e) {
    console.error('FAILED', url.href, '-', e.message);
    skipped++;
  }
}

if (!dryRun && credits.length) {
  fs.mkdirSync(path.dirname(creditsPath), { recursive: true });
  let existing = [];
  try { existing = JSON.parse(fs.readFileSync(creditsPath, 'utf8')); } catch { /* new file */ }
  fs.writeFileSync(creditsPath, JSON.stringify(existing.concat(credits), null, 2));
  console.log('Credits written to', creditsPath);
} else if (!dryRun) {
  console.log('No credits written (nothing imported).');
}

console.log('Done. imported=' + ok + ' refused=' + refused + ' failed=' + skipped);
if (refused) process.exitCode = 2;
