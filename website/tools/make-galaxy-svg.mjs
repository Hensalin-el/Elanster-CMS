/* make-galaxy-svg.mjs
   Generates an ORIGINAL vector starfield. No reference template assets are used.
   Run: node website/tools/make-galaxy-svg.mjs
*/
import fs from 'node:fs';
import path from 'node:path';

const W = 1600;
const H = 900;
let seed = 20261203;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const rr = (a, b) => a + rnd() * (b - a);
const n = (v) => Number(v).toFixed(1);

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Original generated starfield">`);
out.push(`<defs>
  <radialGradient id="violet" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#4b3b78" stop-opacity=".34"/><stop offset="1" stop-color="#4b3b78" stop-opacity="0"/></radialGradient>
  <radialGradient id="ember" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fa6e43" stop-opacity=".20"/><stop offset="1" stop-color="#fa6e43" stop-opacity="0"/></radialGradient>
  <radialGradient id="blue" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#2f4c7a" stop-opacity=".24"/><stop offset="1" stop-color="#2f4c7a" stop-opacity="0"/></radialGradient>
  <radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".35" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>`);

out.push(`<rect width="${W}" height="${H}" fill="#0b0c0e"/>`);
out.push(`<ellipse cx="${n(W * 0.22)}" cy="${n(H * 0.26)}" rx="${n(W * 0.5)}" ry="${n(H * 0.55)}" fill="url(#violet)" transform="rotate(-18 ${n(W * 0.22)} ${n(H * 0.26)})"/>`);
out.push(`<ellipse cx="${n(W * 0.8)}" cy="${n(H * 0.16)}" rx="${n(W * 0.38)}" ry="${n(H * 0.42)}" fill="url(#ember)" transform="rotate(24 ${n(W * 0.8)} ${n(H * 0.16)})"/>`);
out.push(`<ellipse cx="${n(W * 0.6)}" cy="${n(H * 0.78)}" rx="${n(W * 0.52)}" ry="${n(H * 0.46)}" fill="url(#blue)" transform="rotate(-9 ${n(W * 0.6)} ${n(H * 0.78)})"/>`);

const dust = [];
for (let i = 0; i < 520; i++) {
  const x = rr(0, W), y = rr(0, H), r = rr(0.35, 1.35);
  const warm = rnd() > 0.9;
  const op = rr(0.14, 0.78).toFixed(2);
  dust.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${warm ? '#ffd2c4' : '#e9e8ff'}" opacity="${op}"/>`);
}
out.push(`<g>${dust.join('')}</g>`);

const bright = [];
for (let i = 0; i < 16; i++) {
  const x = rr(0, W), y = rr(0, H), r = rr(7, 20);
  bright.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#glow)" opacity="${rr(0.18, 0.5).toFixed(2)}"/>`);
}
out.push(`<g>${bright.join('')}</g>`);
out.push('</svg>');

const file = path.join('website', 'images', 'galaxy.svg');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, out.join('\n'));
console.log('Wrote', file, fs.statSync(file).size, 'bytes');
