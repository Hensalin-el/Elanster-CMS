/* Our own drawn vector art. When a reference is carried by drawings (isometric blocks, layers, charts) the build gets original SVG files in the client's accent colour,
   so the pages never need the reference's artwork and never go without. Everything is generated from simple geometry here: nothing is read from, or copied from, any site. */

export type DrawnArt = { path: string; content: string; about: string };

const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
function mix(hex: string, to: number, t: number): string { const n = parseInt(hex.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => clamp(v + (to - v) * t)); return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); }
const pts = (p: number[][]) => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ");
type Col = { top: string; left: string; right: string; stroke: string };

function cuboid(cx: number, cy: number, a: number, b: number, hgt: number, w: number, h: number, c: Col, sw: number): string {
  const top = [[cx, cy - hgt], [cx + a * w, cy - hgt + a * h], [cx + a * w - b * w, cy - hgt + a * h + b * h], [cx - b * w, cy - hgt + b * h]];
  const left = [[cx - b * w, cy - hgt + b * h], [cx + a * w - b * w, cy - hgt + a * h + b * h], [cx + a * w - b * w, cy + a * h + b * h], [cx - b * w, cy + b * h]];
  const right = [[cx + a * w - b * w, cy - hgt + a * h + b * h], [cx + a * w, cy - hgt + a * h], [cx + a * w, cy + a * h], [cx + a * w - b * w, cy + a * h + b * h]];
  const st = `stroke="${c.stroke}" stroke-width="${sw}" stroke-linejoin="round"`;
  return `<polygon points="${pts(left)}" fill="${c.left}" ${st}/><polygon points="${pts(right)}" fill="${c.right}" ${st}/><polygon points="${pts(top)}" fill="${c.top}" ${st}/>`;
}

/** Three original drawings in the accent colour: a stack of blocks with one band lit, four plates apart, and a rising bar chart (dark ground). */
export function drawnArt(accent: string): DrawnArt[] {
  const acc = /^#[0-9a-f]{6}$/i.test(accent) ? accent.toLowerCase() : "#2563eb";
  const lit: Col = { top: mix(acc, 255, .45), left: acc, right: mix(acc, 0, .28), stroke: "#0b0f0e" };
  const white: Col = { top: "#f6f8f7", left: "#e3e9e8", right: "#cdd6d4", stroke: "#0b0f0e" };
  const out: DrawnArt[] = [];
  { const w = 34, h = 19.6, H = 39, ox = 280, oy = 150; const cubes: { i: number; j: number; k: number }[] = [];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) cubes.push({ i, j, k });
    cubes.sort((p, q) => p.i + p.j + p.k - (q.i + q.j + q.k) || p.k - q.k);
    const g = cubes.map((c) => cuboid(ox + (c.i - c.j) * w, oy + (c.i + c.j) * h + (3 - c.k) * H, 1, 1, H - 1, w, h, c.k === 1 ? lit : white, 1.2)).join("");
    const ground = `<polygon points="${pts([[ox, 253], [ox + 4 * w + 46, 353], [ox, 454], [ox - 4 * w - 46, 353]])}" fill="none" stroke="#7a8785" stroke-width="1" stroke-dasharray="4 5"/>`;
    out.push({ path: "images/art-blocks.svg", about: "drawn art: a stack of isometric blocks with one band in the brand colour (a hero picture; vector, our own drawing)", content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 70 560 440" role="img" aria-label="Stack of blocks with one band lit">${ground}${g}</svg>` }); }
  { const parts: string[] = []; const labels = ["04", "03", "02", "01"];
    for (let k = 0; k < 4; k++) { const cx = 280, cy = 70 + k * 110, w = 150, h = 86, hot = k === 1;
      parts.push(`<polygon points="${pts([[cx - w, cy + h / 2], [cx, cy + h], [cx + w, cy + h / 2], [cx + w, cy + h / 2 + 10], [cx, cy + h + 10], [cx - w, cy + h / 2 + 10]])}" fill="${hot ? acc : "#e3e9e8"}" stroke="#0b0f0e" stroke-width="1.2" stroke-linejoin="round"/><polygon points="${pts([[cx, cy], [cx + w, cy + h / 2], [cx, cy + h], [cx - w, cy + h / 2]])}" fill="${hot ? mix(acc, 255, .45) : "#fff"}" stroke="#0b0f0e" stroke-width="1.2" stroke-linejoin="round"/>`);
      parts.push(cuboid(cx - 20, cy + h / 2 - 8, .5, .5, 20, 30, 17, hot ? lit : white, 1.1)); parts.push(`<text x="40" y="${cy + h / 2 + 4}" font-family="monospace" font-size="12" fill="#566260">${labels[k]}</text>`); }
    out.push({ path: "images/art-layers.svg", about: "drawn art: four plates stacked apart, one in the brand colour (a 'how it is built' picture; vector, our own drawing)", content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 520" role="img" aria-label="Four stacked plates">${parts.join("")}</svg>` }); }
  { const w = 22, h = 12.7, vals = [.8, .86, .95, 1.02, 1.1, 1.18, 1.25, 1.33, 1.5, 1.68, 1.86, 2.06];
    const dark: Col = { top: "#25302f", left: "#161d1c", right: "#0d1211", stroke: "rgba(255,255,255,.42)" }; const hot: Col = { top: mix(acc, 255, .45), left: acc, right: mix(acc, 0, .28), stroke: "rgba(255,255,255,.55)" };
    const bars = vals.map((v, i) => cuboid(70 + i * w * 1.9, 270 + i * h * 1.9, 1, 1, v * 100, w, h, i === vals.length - 1 ? hot : dark, 1)).join("");
    out.push({ path: "images/art-bars.svg", about: "drawn art: an isometric bar chart that rises, the last bar in the brand colour, made for a DARK section (sample shape only, no real figures; vector, our own drawing)", content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 520" role="img" aria-label="Bars rising, the last one highlighted">${bars}</svg>` }); }
  return out;
}

/** Drawn art suits sites carried by drawings and product pictures, not a church or a restaurant that needs real photographs. */
export function wantsDrawnArt(kind: string | undefined, text = ""): boolean {
  const t = `${kind ?? ""} ${text}`.toLowerCase();
  if (/church|ministry|restaurant|caf[eé]|bakery|hotel|salon|clinic|school|wedding|photograph/.test(t)) return false;
  return /agency|software|saas|app\b|platform|tech|startup|lead|marketing|consult|finance|fintech|analytics|data|ai\b|cloud|b2b/.test(t);
}

/* Picture tiles: eight different isometric scenes (plates, a path of blocks, a block in a cage, linked blocks, bars, a tiled floor, clusters, steps) on a faint
   isometric grid, one block lit in the brand colour. They fill card grids (services, playbooks, cases) the way a drawn tile does. Original geometry, no site's artwork. */
type Box = { x: number; y: number; z: number; a: number; b: number; h: number; lit?: boolean };

export function drawnTiles(accent: string): DrawnArt[] {
  const acc = /^#[0-9a-f]{6}$/i.test(accent) ? accent.toLowerCase() : "#2563eb";
  const lit: Col = { top: mix(acc, 255, .4), left: acc, right: mix(acc, 0, .3), stroke: "#0b0f0e" };
  const white: Col = { top: "#fbfcfb", left: "#e8edec", right: "#d3dbd9", stroke: "#0b0f0e" };
  const W = 24, H = 13.9;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scene = (boxes: Box[], extra = ""): string => {
    const sorted = [...boxes].sort((p, q) => (p.x + p.y + p.a + p.b) - (q.x + q.y + q.a + q.b) || p.z - q.z);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const parts: string[] = [];
    for (const b of sorted) { const cx = (b.x - b.y) * W, cy = (b.x + b.y) * H - b.z; x0 = Math.min(x0, cx - b.b * W); x1 = Math.max(x1, cx + b.a * W); y0 = Math.min(y0, cy - b.h); y1 = Math.max(y1, cy + (b.a + b.b) * H); parts.push(cuboid(cx, cy, b.a, b.b, b.h, W, H, b.lit ? lit : white, 1.1)); }
    const s = Math.min(1.9, 340 / (x1 - x0 + 1), 200 / (y1 - y0 + 1)); const tx = 200 - ((x0 + x1) / 2) * s, ty = 128 - ((y0 + y1) / 2) * s;
    return `<g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${s.toFixed(3)})">${extra}${parts.join("")}</g>`;
  };
  const wrap = (inner: string, label: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 280" role="img" aria-label="${label}"><defs><pattern id="g" width="48" height="27.8" patternUnits="userSpaceOnUse"><path d="M0 0L48 27.8M0 27.8L48 0" stroke="#dde3e1" stroke-width="1" fill="none"/></pattern></defs><rect width="400" height="280" fill="#f4f5f4"/><rect width="400" height="280" fill="url(#g)"/>${inner}</svg>`;
  const L: [string, Box[], string?][] = [];
  L.push(["Three plates, the top one lit", [{ x: 0, y: 0, z: 0, a: 4, b: 4, h: 6 }, { x: 0, y: 0, z: 26, a: 4, b: 4, h: 6 }, { x: 0, y: 0, z: 52, a: 4, b: 4, h: 6, lit: true }]]);
  L.push(["A path of blocks with one lit", [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [3, 2], [4, 2]].map(([x, y], i) => ({ x, y, z: 0, a: 1, b: 1, h: i === 0 ? 30 : 14, lit: i === 0 }))]);
  const cageEdges = (() => { const P = (x: number, y: number, z: number) => `${((x - y) * W).toFixed(1)},${((x + y) * H - z).toFixed(1)}`; const e = [[[0, 0, 0], [3, 0, 0]], [[3, 0, 0], [3, 3, 0]], [[3, 3, 0], [0, 3, 0]], [[0, 3, 0], [0, 0, 0]], [[0, 0, 100], [3, 0, 100]], [[3, 0, 100], [3, 3, 100]], [[3, 3, 100], [0, 3, 100]], [[0, 3, 100], [0, 0, 100]], [[0, 0, 0], [0, 0, 100]], [[3, 0, 0], [3, 0, 100]], [[3, 3, 0], [3, 3, 100]], [[0, 3, 0], [0, 3, 100]]];
    return e.map(([p, q]) => `<polyline points="${P(p[0], p[1], p[2])} ${P(q[0], q[1], q[2])}" stroke="#0b0f0e" stroke-width="1" stroke-dasharray="4 4" fill="none"/>`).join(""); })();
  L.push(["A lit block inside a dashed cage", [{ x: 0, y: 0, z: 0, a: 3, b: 3, h: 4 }, { x: 1, y: 1, z: 4, a: 1, b: 1, h: 44, lit: true }], cageEdges]);
  L.push(["Two blocks joined by a link", [{ x: 0, y: 0, z: 0, a: 1.4, b: 1.4, h: 44 }, { x: 1.4, y: 0.5, z: 0, a: 2, b: .4, h: 4 }, { x: 3.4, y: 0, z: 0, a: 1.4, b: 1.4, h: 44, lit: true }]]);
  L.push(["Bars of different heights, one lit", Array.from({ length: 12 }, (_, i) => ({ x: i % 4, y: Math.floor(i / 4), z: 0, a: .9, b: .9, h: 16 + Math.round(rnd() * 64), lit: i === 6 }))]);
  L.push(["A tiled floor with three lit blocks", [...Array.from({ length: 25 }, (_, i) => ({ x: i % 5, y: Math.floor(i / 5), z: 0, a: .92, b: .92, h: 4 })), { x: 1, y: 1, z: 4, a: .8, b: .8, h: 22, lit: true }, { x: 3, y: 2, z: 4, a: .8, b: .8, h: 22, lit: true }, { x: 2, y: 4, z: 4, a: .8, b: .8, h: 22 }]]);
  L.push(["A cluster of blocks, two lit", Array.from({ length: 16 }, (_, i) => ({ x: i % 4, y: Math.floor(i / 4), z: 0, a: .95, b: .95, h: 14 + Math.round(rnd() * 46), lit: i === 5 || i === 10 }))]);
  L.push(["Steps rising to a lit block", Array.from({ length: 6 }, (_, i) => ({ x: i, y: 0, z: 0, a: 1, b: 2, h: 14 + i * 12, lit: i === 5 }))]);
  return L.map(([label, boxes, extra], i) => ({ path: `images/tile-${i + 1}.svg`, about: `drawn picture tile ${i + 1} (isometric grid ground, ${label}; vector, our own drawing). USE the tile pictures for the picture tiles of every tile grid on the site (services, playbooks, cases), one tile per card, in order, with an empty alt=""`, content: wrap(scene(boxes as Box[], extra ?? ""), label) }));
}
