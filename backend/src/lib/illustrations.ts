import type { DraftFile } from "@/db/schema";
import { cleanSvg } from "./draftassets";

/* Designed art for generated sites, with no API key and no network.
   Every picture is built from three layers so it reads as a composition and not as clip-art:
   1. a BACKDROP in one of six styles (isometric, orbit, ribbon, bento, lines, blocks): tints, hairlines and a faint dot field in the site's own colours;
   2. a FOCAL motif chosen from the subject's words (flow of connected nodes, overlapping circles for people, chart, shield, orbit, cloud, calm rings and leaves, bowl, beams, stacked pages, blocks),
      placed off-centre on a clear plate so there is one obvious point of interest and plenty of empty space around it;
   3. a few small ornaments that never touch the focal point.
   Everything is deterministic: the same options give the same SVG, so a rebuild never changes a picture the client has already seen.
   Only the palette's colours are used (with opacity), and the result is checked with the same rules as an uploaded SVG. */

export type Palette = { ground: string; ink: string; accent: string; soft: string; contrast?: string };
export type IllustrationKind = "hero" | "feature" | "card" | "banner" | "spot";
export type IllustrationStyle = "isometric" | "orbit" | "ribbon" | "bento" | "lines" | "blocks";
export type IllustrationOptions = { kind: IllustrationKind; subject: string; palette: Palette; width: number; height: number; seed?: string; style?: IllustrationStyle | "auto" };

export const ILLUSTRATION_STYLES: readonly IllustrationStyle[] = ["isometric", "orbit", "ribbon", "bento", "lines", "blocks"];
/** Default pixel sizes per kind: the build agent can still pass its own. */
export const ART_SIZES: Record<IllustrationKind, { width: number; height: number }> = {
  hero: { width: 1600, height: 1000 }, banner: { width: 1600, height: 560 }, feature: { width: 1200, height: 900 }, card: { width: 800, height: 600 }, spot: { width: 480, height: 480 },
};

/* ---------- colour helpers ---------- */

const safeHex = (c: string | undefined, fallback: string) => {
  const m = (c ?? "").trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return fallback;
  return `#${(m[1].length === 3 ? [...m[1]].map((x) => x + x).join("") : m[1]).toLowerCase()}`;
};
const rgbOf = (c: string): [number, number, number] => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (ch: number[]) => `#${ch.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
const mixHex = (c: string, to: [number, number, number], t: number) => { const a = rgbOf(c); return toHex(a.map((v, i) => v * (1 - t) + to[i] * t)); };
const lum = (c: string) => { const [r, g, b] = rgbOf(c).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const WHITE: [number, number, number] = [255, 255, 255], BLACK: [number, number, number] = [0, 0, 0];

/** A coherent palette from one brand colour. Ground is a whisper of the brand (or a deep shade for dark sites), ink is pushed away from the ground until the text contrast is at least 4.5,
    the accent is the brand itself (nudged until it stands out from the ground at 3:1 or better), soft is a mid tint for fills. */
export function paletteFrom(brand: string, dark = false): Palette {
  const b = safeHex(brand, "#2563eb");
  const ground = dark ? mixHex(b, BLACK, 0.88) : mixHex(b, WHITE, 0.96);
  const away = dark ? WHITE : BLACK;
  let ink = mixHex(b, away, dark ? 0.9 : 0.82);
  for (let t = dark ? 0.92 : 0.85; ratio(ink, ground) < 4.5 && t < 1; t += 0.03) ink = mixHex(b, away, t);
  if (ratio(ink, ground) < 4.5) ink = dark ? "#ffffff" : "#000000";
  let accent = b;
  for (let t = 0.1; ratio(accent, ground) < 3 && t <= 0.8; t += 0.1) accent = mixHex(b, away, t);
  const soft = dark ? mixHex(b, BLACK, 0.55) : mixHex(b, WHITE, 0.78);
  const contrast = ratio("#ffffff", accent) >= ratio("#0b0b0b", accent) ? "#ffffff" : "#0b0b0b";
  return { ground, ink, accent, soft, contrast };
}

/* ---------- seeded randomness ---------- */

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** mulberry32: small, fast and the same on every machine. */
function prng(seed: string) {
  let a = hash(seed);
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const n = (v: number) => String(Math.round(v * 10) / 10);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/* ---------- drawing context ---------- */

type Pal = Required<Palette>;
type Ctx = { P: Pal; r: () => number; w: number; h: number; hw: number; id: string };
const fl = (c: string, o = 1) => (o >= 1 ? `fill="${c}"` : `fill="${c}" fill-opacity="${n(o)}"`);
const st = (c: string, w: number, o = 1) => `fill="none" stroke="${c}" stroke-width="${n(w)}"${o < 1 ? ` stroke-opacity="${n(o)}"` : ""} stroke-linecap="round" stroke-linejoin="round"`;
const circ = (x: number, y: number, r: number, attrs: string) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" ${attrs}/>`;
const rect = (x: number, y: number, w: number, h: number, rx: number, attrs: string) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}" ${attrs}/>`;
const path = (d: string, attrs: string) => `<path d="${d}" ${attrs}/>`;

/* ---------- focal motifs (local space: -100..100 on both axes, y down) ---------- */

type Motif = "flow" | "people" | "chart" | "shield" | "orbit" | "cloud" | "care" | "food" | "build" | "learn" | "blocks";
const MOTIF_WORDS: [Motif, RegExp][] = [
  ["cloud", /\bcloud|hosting|\bserver|storage|backup|upload|download|deploy/i],
  ["shield", /shield|secur|safe(ty|guard)?\b|privacy|protect|\block|encrypt|complian|\bdata\b|\btrust|insur|\bguard/i],
  ["orbit", /\bplug|integrat|\bapi\b|connector|ecosystem|\bsync|extension|add-?on|marketplace|\bapps\b/i],
  ["flow", /workflow|automat|pipeline|\bprocess|\bflow|\bsteps?\b|routing|\bsequence|\bzap|trigger/i],
  ["chart", /chart|analytic|report|metric|insight|dashboard|\bstats?\b|\bgrowth|revenue|forecast|\bkpi|performance|finance|account/i],
  ["people", /\bteam|people|community|\bstaff|customers?|clients?|collaborat|together|member|family|about us|network|social/i],
  ["care", /clean|clinic|health|wellness|\bcare\b|\bspa\b|dental|therap|calm|natural|organic|fresh|\bfit(ness)?\b|yoga|salon|beauty|garden|nurs/i],
  ["food", /food|cook|kitchen|\bmeal|\bdish|recipe|restaurant|caf[eé]|bak(e|ery)|\bmenu|chef|dining|coffee|catering/i],
  ["build", /\bbuild|construct|\btool|repair|renovat|plumb|electric|carpent|workshop|trade|engineer|roof|architect|garage|install/i],
  ["learn", /learn|school|course|educat|training|lesson|student|academy|\bbook|library|knowledge|tutor|study|guide|docs?\b|document/i],
];
const motifFor = (subject: string): Motif => MOTIF_WORDS.find(([, re]) => re.test(subject))?.[0] ?? "blocks";

const shieldPath = "M0 -90 L70 -62 V-5 C70 45 35 75 0 92 C-35 75 -70 45 -70 -5 V-62 Z";
const cloudShape = (x: number, y: number, k: number, attrs: string) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${circ(-40, 10, 30, attrs)}${circ(2, -12, 42, attrs)}${circ(44, 12, 28, attrs)}${rect(-62, 10, 134, 32, 16, attrs)}</g>`;

const MOTIF_DRAW: Record<Motif, (c: Ctx, hw: number) => string> = {
  flow(c, hw) {
    const { P, r } = c; const ys = [-38, 22, -18, 40, -30].map((y) => y + (r() - 0.5) * 14);
    const xs = [-78, -40, 0, 40, 78]; let links = "", cards = "";
    for (let i = 0; i < 4; i++) links += path(`M${xs[i]} ${n(ys[i])} C${xs[i] + 24} ${n(ys[i])} ${xs[i + 1] - 24} ${n(ys[i + 1])} ${xs[i + 1]} ${n(ys[i + 1])}`, st(P.ink, hw * 1.6, 0.45));
    // The accent route runs through every node, dashed, so the eye follows the flow from left to right
    links += path(`M${xs[0]} ${n(ys[0])} ${xs.slice(1).map((x, i) => `S${x - 20} ${n(ys[i + 1])} ${x} ${n(ys[i + 1])}`).join(" ")}`, `${st(P.accent, hw * 2.6, 0.9)} stroke-dasharray="${n(hw * 9)} ${n(hw * 7)}"`);
    xs.forEach((x, i) => {
      const y = ys[i], big = i === 2, w = big ? 44 : 30, h = big ? 34 : 22;
      cards += rect(x - w / 2 + 3, y - h / 2 + 5, w, h, 7, fl(P.ink, 0.1));
      cards += rect(x - w / 2, y - h / 2, w, h, 7, big ? fl(P.accent) : `${fl(P.ground)} stroke="${P.ink}" stroke-opacity="0.35" stroke-width="${n(hw)}"`);
      if (big) cards += path(`M${x - 9} ${n(y + 1)} l6 6 l12 -13`, st(P.contrast, hw * 3));
      else cards += rect(x - w / 2 + 5, y - 3, w - 10, 4, 2, fl(P.soft, 0.9)) + circ(x - w / 2 + 6, y - h / 2 + 5, 2.4, fl(P.accent));
      cards += circ(x - w / 2, y, 2.6, fl(P.soft)) + circ(x + w / 2, y, 2.6, fl(P.soft));
    });
    return links + cards;
  },
  people(c, hw) {
    const { P } = c; const dots: [number, number, number][] = [[-38, 8, 44], [26, -20, 36], [48, 40, 30], [-6, -52, 26]];
    const tones: [string, number][] = [[P.soft, 0.95], [P.accent, 0.92], [P.ink, 0.88], [P.accent, 0.4]];
    let s = path("M-88 70 A100 100 0 0 1 88 70", st(P.ink, hw, 0.25)) + path("M-70 86 A110 110 0 0 1 70 86", `${st(P.ink, hw, 0.18)} stroke-dasharray="${n(hw * 3)} ${n(hw * 6)}"`);
    dots.forEach(([x, y, r], i) => { s += circ(x + 5, y + 6, r, fl(P.ink, 0.08)) + circ(x, y, r, fl(tones[i][0], tones[i][1])) + circ(x, y, r + 9, st(P.ink, hw, 0.3)); });
    return s + circ(-70, -40, 5, fl(P.accent)) + circ(78, 6, 4, fl(P.soft)) + circ(-62, 60, 3.4, fl(P.ink, 0.5));
  },
  chart(c, hw) {
    const { P, r } = c; let s = rect(-80, -52, 170, 124, 12, fl(P.ink, 0.07)) + rect(-90, -62, 170, 124, 12, `${fl(P.ground)} stroke="${P.ink}" stroke-opacity="0.3" stroke-width="${n(hw)}"`);
    for (let i = 0; i < 4; i++) s += path(`M-76 ${-30 + i * 22} H66`, st(P.ink, hw, 0.12));
    const hs: number[] = []; let v = 18; for (let i = 0; i < 6; i++) { v += 8 + r() * 14; hs.push(Math.min(v, 82)); }
    hs.forEach((hh, i) => { s += rect(-72 + i * 23, 50 - hh * 0.8, 15, hh * 0.8, 4, fl(i === 5 ? P.accent : P.soft, i === 5 ? 1 : 0.9)); });
    const pts = hs.map((hh, i) => `${-64.5 + i * 23} ${n(40 - hh * 0.8 - 8)}`);
    s += path(`M${pts.join(" L")}`, st(P.ink, hw * 2.2, 0.85)) + pts.map((p) => circ(Number(p.split(" ")[0]), Number(p.split(" ")[1]), 3, `${fl(P.ground)} stroke="${P.ink}" stroke-width="${n(hw * 1.4)}"`)).join("");
    const cr = 2 * Math.PI * 24;   // a ring gauge hangs off the card's corner for depth
    return s + circ(66, -52, 24, st(P.soft, 11)) + `<circle cx="66" cy="-52" r="24" ${st(P.accent, 11)} stroke-dasharray="${n(cr * 0.68)} ${n(cr)}" transform="rotate(-90 66 -52)"/>`;
  },
  shield(c, hw) {
    const { P } = c; const sh = (dx: number, dy: number, k: number, attrs: string) => `<g transform="translate(${dx} ${dy}) scale(${k})"><path d="${shieldPath}" ${attrs}/></g>`;
    let s = sh(-26, 10, 0.92, `${fl(P.soft, 0.45)} stroke="${P.ink}" stroke-opacity="0.25" stroke-width="${n(hw)}"`) + sh(-12, 4, 0.96, fl(P.soft, 0.9));
    s += sh(4, 0, 1, fl(P.accent)) + sh(4, 0, 0.82, `fill="none" stroke="${P.contrast}" stroke-opacity="0.35" stroke-width="${n(hw)}"`);
    s += rect(-14, -4, 36, 32, 7, fl(P.contrast)) + path("M-6 -4 V-14 a12 12 0 0 1 24 0 V-4", st(P.contrast, 6)) + circ(4, 11, 4.5, fl(P.accent)) + rect(2.5, 13, 3, 8, 1.5, fl(P.accent));
    for (let i = 0; i < 3; i++) s += rect(-96, -30 + i * 20, 36 - i * 8, 7, 3.5, fl(P.ink, 0.5 - i * 0.12)) + circ(-100, -26.5 + i * 20, 2.6, fl(P.accent));
    return s;
  },
  orbit(c, hw) {
    const { P, r } = c; let s = circ(0, 0, 44, fl(P.accent, 0.14)) + circ(0, 0, 100, st(P.ink, hw, 0.22));
    const ell: [number, number, number][] = [[92, 34, -22], [92, 34, 38], [64, 64, 0]];
    ell.forEach(([rx, ry, rot]) => { s += `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" ${st(P.ink, hw * 1.3, 0.35)} transform="rotate(${rot})"/>`; });
    s += circ(5, 7, 26, fl(P.ink, 0.1)) + circ(0, 0, 26, fl(P.accent)) + circ(-8, -9, 7, fl(P.contrast, 0.35));
    ell.forEach(([rx, ry, rot], i) => {
      const t = r() * Math.PI * 2, a = (rot * Math.PI) / 180, x = rx * Math.cos(t) * Math.cos(a) - ry * Math.sin(t) * Math.sin(a), y = rx * Math.cos(t) * Math.sin(a) + ry * Math.sin(t) * Math.cos(a);
      s += circ(x, y, 12 - i * 2, `${fl(P.ground)} stroke="${P.accent}" stroke-width="${n(hw * 2)}"`) + circ(x, y, 4.5 - i * 0.8, fl(i === 1 ? P.ink : P.soft));
    });
    return s;
  },
  cloud(c, hw) {
    const { P } = c; let s = cloudShape(-34, -44, 0.62, fl(P.soft, 0.7)) + cloudShape(14, 6, 1, fl(P.ink, 0.08)) + cloudShape(4, -6, 1, fl(P.accent));
    s += cloudShape(4, -6, 0.62, fl(P.contrast, 0.12));
    [-46, -12, 24].forEach((x, i) => { s += path(`M${x} 62 V${30 + i * 4}`, `${st(P.ink, hw * 1.6, 0.4)} stroke-dasharray="${n(hw * 4)} ${n(hw * 5)}"`) + circ(x, 28 + i * 4, 3.4, fl(P.accent)); });
    return s + rect(-70, 76, 140, 10, 5, fl(P.ink, 0.12)) + rect(-52, 76, 56, 10, 5, fl(P.soft));
  },
  care(c, hw) {
    const { P } = c; let s = circ(0, 0, 96, st(P.ink, hw, 0.2)) + circ(0, 0, 74, st(P.soft, hw * 3, 0.8)) + circ(0, 0, 50, fl(P.soft, 0.55));
    const leaf = "M0 62 C-48 30 -48 -30 0 -64 C48 -30 48 30 0 62 Z";
    s += `<g transform="translate(26 10) rotate(38) scale(0.78)">${path(leaf, fl(P.soft))}</g>` + `<g transform="translate(-6 0) rotate(-12)">${path(leaf, fl(P.accent))}${path("M0 56 V-46", st(P.contrast, hw * 1.6, 0.6))}${path("M0 10 L-16 -6 M0 -10 L16 -26 M0 28 L16 12", st(P.contrast, hw * 1.2, 0.45))}</g>`;
    return s + path("M70 30 C84 50 88 58 70 72 C52 58 56 50 70 30 Z", fl(P.accent, 0.8)) + circ(-72, -46, 5, fl(P.accent, 0.8)) + circ(-80, 44, 3.4, fl(P.ink, 0.4));
  },
  food(c, hw) {
    const { P } = c; let s = "";
    [-34, 0, 34].forEach((x, i) => { s += path(`M${x} -8 C${x - 14} -26 ${x + 14} -42 ${x} -62 C${x - 6} -72 ${x + 4} -80 ${x} -84`, st(P.ink, hw * 2, 0.35 + i * 0.05)); });
    s += path("M-66 14 H78 A72 62 0 0 1 -66 14 Z", fl(P.ink, 0.1)) + path("M-72 4 H72 A72 62 0 0 1 -72 4 Z", fl(P.accent));
    s += path("M-60 22 A62 50 0 0 0 -12 60", st(P.contrast, hw * 2, 0.35)) + rect(-82, -6, 164, 14, 7, fl(P.soft)) + rect(-28, 62, 56, 10, 5, fl(P.ink, 0.85));
    return s + circ(-30, -12, 9, fl(P.accent, 0.85)) + circ(-6, -16, 7, fl(P.ink, 0.8)) + circ(18, -12, 10, fl(P.soft)) + circ(40, -14, 6, fl(P.accent, 0.6));
  },
  build(c, hw) {
    const { P } = c; let s = rect(-96, 66, 192, 10, 5, fl(P.ink, 0.85));
    const row = (y: number, count: number, x0: number) => { for (let i = 0; i < count; i++) s += rect(x0 + i * 34, y, 30, 22, 3, fl(i === 1 ? P.accent : P.soft, 0.95)); };
    row(44, 3, -92); row(20, 2, -75); row(-4, 1, -58);
    s += rect(30, -86, 16, 152, 3, fl(P.accent)) + rect(-26, -86, 98, 14, 3, fl(P.accent, 0.9)) + path("M46 -72 L72 -72 L46 -46", st(P.ink, hw * 1.6, 0.5));
    s += path("M-6 -72 V-30", st(P.ink, hw * 1.8, 0.8)) + path("M-6 -30 a7 7 0 1 1 7 7", st(P.ink, hw * 1.8, 0.8)) + rect(-24, -8 + 12, 36, 20, 3, `${fl(P.ground)} stroke="${P.ink}" stroke-width="${n(hw * 1.2)}"`);
    for (let i = 0; i < 6; i++) s += path(`M${30} ${-70 + i * 22} L${46} ${-58 + i * 22}`, st(P.contrast, hw * 1.4, 0.45));
    return s + circ(-82, -40, 5, fl(P.soft)) + circ(78, 36, 4, fl(P.soft));
  },
  learn(c, hw) {
    const { P } = c; let s = circ(30, -20, 70, fl(P.soft, 0.4));
    const tones: [string, number][] = [[P.ink, 0.14], [P.soft, 0.7], [P.soft, 0.95], [P.ground, 1]];
    tones.forEach(([col, o], i) => { const x = -70 + i * 12, y = 40 - i * 17; s += rect(x, y - 100, 112, 140, 9, `${fl(col, o)} stroke="${P.ink}" stroke-opacity="${i === 3 ? 0.4 : 0.22}" stroke-width="${n(hw)}"`); });
    const x = -22, y = -60; s += rect(x + 14, y + 4, 56, 10, 5, fl(P.accent)) + rect(x + 14, y + 26, 76, 5, 2.5, fl(P.soft)) + rect(x + 14, y + 40, 62, 5, 2.5, fl(P.soft)) + rect(x + 14, y + 54, 70, 5, 2.5, fl(P.soft)) + rect(x + 14, y + 74, 40, 24, 5, fl(P.accent, 0.18)) + path(`M${x + 68} ${y - 14} V${y + 30} L${x + 78} ${y + 20} L${x + 88} ${y + 30} V${y - 14} Z`, fl(P.accent));
    return s + circ(-84, 60, 5, fl(P.accent)) + circ(86, 40, 4, fl(P.ink, 0.5));
  },
  blocks(c, hw) {
    const { P, r } = c; let s = ""; const cell = 62, o = -93;
    const fills: [string, number][] = [[P.soft, 0.95], [P.accent, 0.9], [P.ink, 0.85], [P.soft, 0.5], [P.accent, 0.35]];
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) {
      const x = o + gx * cell, y = o + gy * cell, [col, op] = fills[Math.floor(r() * fills.length)], k = Math.floor(r() * 5);
      if (gx === 1 && gy === 1) { s += circ(x + cell / 2 + 4, y + cell / 2 + 5, 38, fl(P.ink, 0.1)) + circ(x + cell / 2, y + cell / 2, 38, fl(P.accent)); continue; }
      const a = `${fl(col, op)}`;
      s += k === 0 ? rect(x + 4, y + 4, cell - 8, cell - 8, 6, a) : k === 1 ? path(`M${x + 4} ${y + cell - 4} V${y + 4} A${cell - 8} ${cell - 8} 0 0 1 ${x + cell - 4} ${y + cell - 4} Z`, a) : k === 2 ? circ(x + cell / 2, y + cell / 2, 24, a) : k === 3 ? path(`M${x + 4} ${y + cell - 4} L${x + cell - 4} ${y + cell - 4} L${x + 4} ${y + 4} Z`, a) : rect(x + 4, y + 18, cell - 8, 26, 13, `${fl(P.ground)} stroke="${P.ink}" stroke-opacity="0.4" stroke-width="${n(hw)}"`);
    }
    return s;
  },
};

/* ---------- backdrops (pixel space, behind the focal motif) ---------- */

const cube = (x: number, y: number, s: number, top: string, left: string, right: string) => {
  const k = 0.866 * s;
  return `<polygon points="${n(x)},${n(y - s)} ${n(x + k)},${n(y - s / 2)} ${n(x)},${n(y)} ${n(x - k)},${n(y - s / 2)}" ${top}/>`
    + `<polygon points="${n(x - k)},${n(y - s / 2)} ${n(x)},${n(y)} ${n(x)},${n(y + s)} ${n(x - k)},${n(y + s / 2)}" ${left}/>`
    + `<polygon points="${n(x)},${n(y)} ${n(x + k)},${n(y - s / 2)} ${n(x + k)},${n(y + s / 2)} ${n(x)},${n(y + s)}" ${right}/>`;
};

/** `side` is -1 when the focal point sits on the left, +1 on the right; backdrops put their weight on the opposite side so the focal point has room. */
const BACKDROP: Record<IllustrationStyle, (c: Ctx, side: number) => string> = {
  isometric(c, side) {
    const { P, r, w, h, hw } = c; const m = Math.min(w, h), step = Math.max(56, m / 7); let s = "";
    for (let x = -h * 1.732; x < w + 40; x += step) s += `<path d="M${n(x)} 0 L${n(x + h * 1.732)} ${n(h)} M${n(x + h * 1.732)} 0 L${n(x)} ${n(h)}" ${st(P.ink, hw, 0.07)}/>`;
    for (let i = 0; i < 5; i++) {
      const k = m * (0.07 + r() * 0.1), x = side < 0 ? w * (0.62 + r() * 0.34) : w * (0.04 + r() * 0.34), y = h * (0.2 + r() * 0.62);
      const tone = i === 0 ? P.accent : P.soft, o = i === 0 ? 0.85 : 0.5 + r() * 0.4;
      s += cube(x, y, k, fl(tone, o), fl(P.ink, 0.1 + r() * 0.06), fl(P.ink, 0.2 + r() * 0.06));
    }
    return s;
  },
  orbit(c, side) {
    const { P, r, w, h, hw } = c; const m = Math.min(w, h), cx = side < 0 ? w * 0.92 : w * 0.08, cy = h * (r() < 0.5 ? 0.15 : 0.85); let s = circ(cx, cy, m * 0.34, fl(P.soft, 0.4));
    for (let k = 1; k <= 7; k++) {
      const rad = m * (0.18 + k * 0.17); s += circ(cx, cy, rad, st(P.ink, hw, 0.13));
      if (k % 2) { const a = r() * Math.PI * 2; s += circ(cx + rad * Math.cos(a), cy + rad * Math.sin(a), m * 0.011 + k, fl(k === 3 ? P.accent : P.ink, k === 3 ? 0.9 : 0.35)); }
    }
    return s;
  },
  ribbon(c, side) {
    const { P, r, w, h } = c; let s = ""; const tones: [string, number][] = [[P.soft, 0.55], [P.accent, 0.12], [P.ink, 0.05], [P.soft, 0.85]];
    tones.forEach(([col, o], i) => {
      const y0 = h * (0.15 + i * 0.2 + r() * 0.1), th = h * (0.18 + r() * 0.16), a = h * (0.18 + r() * 0.24) * (side < 0 ? 1 : -1), b = h * (r() * 0.3 - 0.15);
      s += path(`M-20 ${n(y0)} C${n(w * 0.3)} ${n(y0 - a)} ${n(w * 0.6)} ${n(y0 + a)} ${n(w + 20)} ${n(y0 + b)} L${n(w + 20)} ${n(y0 + b + th)} C${n(w * 0.6)} ${n(y0 + a + th)} ${n(w * 0.3)} ${n(y0 - a + th)} -20 ${n(y0 + th)} Z`, fl(col, o));
    });
    const y = h * (0.7 + r() * 0.15); return s + path(`M-20 ${n(y)} C${n(w * 0.3)} ${n(y - h * 0.2)} ${n(w * 0.6)} ${n(y + h * 0.2)} ${n(w + 20)} ${n(y - h * 0.05)}`, st(P.accent, Math.max(3, h / 160), 0.85));
  },
  bento(c, side) {
    const { P, r, w, h, hw } = c; const g = Math.min(w, h) / 5, gap = g * 0.14; let s = "", accents = 0, count = 0;
    for (let gy = 0; gy * g < h + g; gy++) for (let gx = 0; gx * g < w + g; gx++) {
      const onFocalSide = side < 0 ? gx * g < w * 0.5 : gx * g > w * 0.5;
      if (count > 70 || r() < (onFocalSide ? 0.78 : 0.4)) continue; count++;
      const wide = r() < 0.3 ? 2 : 1, x = gx * g + gap / 2, y = gy * g + gap / 2, tw = g * wide - gap, th = g - gap, roll = r();
      if (roll < 0.1 && accents < 2) { accents++; s += rect(x, y, tw, th, g * 0.12, fl(P.accent, 0.85)); }
      else if (roll < 0.55) s += rect(x, y, tw, th, g * 0.12, fl(P.soft, 0.25 + r() * 0.5));
      else s += rect(x, y, tw, th, g * 0.12, `${fl(P.ground)} stroke="${P.ink}" stroke-opacity="0.14" stroke-width="${n(hw)}"`) + rect(x + g * 0.12, y + th - g * 0.24, tw * 0.4, g * 0.06, g * 0.03, fl(P.ink, 0.18));
    }
    return s;
  },
  lines(c, side) {
    const { P, r, w, h, hw } = c; let s = ""; const rows = 20, phase = r() * 6, amp = h * (0.07 + r() * 0.06);
    for (let i = 0; i < rows; i++) {
      const y = h * (0.05 + (i / (rows - 1)) * 0.9), a = amp * Math.sin(phase + i * 0.35) * side, b = amp * Math.cos(phase + i * 0.3) * -side * 1.2, hot = i === 6 || i === 13;
      s += path(`M-20 ${n(y)} C${n(w * 0.3)} ${n(y + a)} ${n(w * 0.65)} ${n(y + b)} ${n(w + 20)} ${n(y - a / 2)}`, hot ? st(P.accent, hw * 2.6, 0.7) : st(P.ink, hw, 0.11));
    }
    return s;
  },
  blocks(c, side) {
    const { P, r, w, h } = c; const m = Math.min(w, h); let s = ""; const bx = side < 0 ? w : 0;
    s += path(`M${n(bx)} ${n(h)} L${n(bx)} ${n(h - m * 0.7)} A${n(m * 0.7)} ${n(m * 0.7)} 0 0 ${side < 0 ? 0 : 1} ${n(bx + (side < 0 ? -m * 0.7 : m * 0.7))} ${n(h)} Z`, fl(P.accent, 0.14));
    for (let i = 0; i < 9; i++) {
      const sz = m * (0.1 + r() * 0.22), x = side < 0 ? w * (0.5 + r() * 0.5) - sz : w * r() * 0.5, y = h * r() * 0.9, roll = r(), col = roll < 0.2 ? P.accent : roll < 0.7 ? P.soft : P.ink, o = col === P.ink ? 0.06 : col === P.accent ? 0.2 : 0.4 + r() * 0.4;
      s += i % 3 === 0 ? circ(x + sz / 2, y + sz / 2, sz / 2, fl(col, o)) : rect(x, y, sz, sz * (0.5 + r() * 0.8), sz * 0.12, fl(col, o));
    }
    return s;
  },
};

/** Small details sprinkled around the edges: plus marks, rings and dots. They keep clear of the focal point so it stays the one thing that is looked at. */
function ornaments(c: Ctx, fx: number, fy: number, fr: number, count: number) {
  const { P, r, w, h, hw } = c; let s = "";
  for (let i = 0, tries = 0; i < count && tries < 60; tries++) {
    const x = w * (0.04 + r() * 0.92), y = h * (0.06 + r() * 0.88), kind = Math.floor(r() * 3), z = Math.min(w, h) * (0.008 + r() * 0.01);
    if (Math.hypot(x - fx, y - fy) < fr * 1.25) continue; i++;
    s += kind === 0 ? circ(x, y, z, fl(P.accent, 0.8)) : kind === 1 ? circ(x, y, z * 1.8, st(P.ink, hw * 1.2, 0.4)) : path(`M${n(x - z * 1.6)} ${n(y)} H${n(x + z * 1.6)} M${n(x)} ${n(y - z * 1.6)} V${n(y + z * 1.6)}`, st(P.ink, hw * 1.3, 0.5));
  }
  return s;
}

/** A designed, deterministic SVG picture for a subject. See the header comment for how it is composed. */
export function illustration(o: IllustrationOptions): string {
  const w = Math.round(Math.min(Math.max(o.width || 1200, 120), 2400)), h = Math.round(Math.min(Math.max(o.height || 800, 80), 2400));
  const pal = o.palette ?? ({} as Palette);
  const ground = safeHex(pal.ground, "#f8fafc"), ink = safeHex(pal.ink, "#0f172a"), accent = safeHex(pal.accent, "#2563eb");
  const P: Pal = { ground, ink, accent, soft: safeHex(pal.soft, mixHex(accent, WHITE, 0.78)), contrast: safeHex(pal.contrast, ratio("#ffffff", accent) >= ratio("#0b0b0b", accent) ? "#ffffff" : "#0b0b0b") };
  const subject = (o.subject ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const full = `${o.seed ?? ""}|${subject}|${o.kind}|${w}x${h}`;
  const style: IllustrationStyle = o.style && o.style !== "auto" && ILLUSTRATION_STYLES.includes(o.style) ? o.style : ILLUSTRATION_STYLES[hash(full) % ILLUSTRATION_STYLES.length];
  const r = prng(full), motif = motifFor(subject);
  const id = `a${hash(full).toString(36)}`, m = Math.min(w, h), hw = Math.max(1, Math.round((m / 600) * 10) / 10);
  const c: Ctx = { P, r, w, h, hw, id };

  // The focal point sits off-centre on wide pictures (a clear left or right), near the centre on tall or square ones.
  const wide = w / h > 1.35, side = r() < 0.5 ? -1 : 1;
  const fx = wide ? w * (side > 0 ? 0.66 : 0.34) : w * (0.5 + (r() - 0.5) * 0.08), fy = h * (0.5 + (r() - 0.5) * 0.08);
  const share = o.kind === "hero" ? 0.38 : o.kind === "spot" ? 0.4 : o.kind === "card" ? 0.34 : 0.36;
  const R = m * share, u = R / 100, backSide = wide ? -side : side;   // backdrop weight goes to the side opposite the focal point

  const dots = `<pattern id="${id}d" width="${n(Math.max(14, m / 40))}" height="${n(Math.max(14, m / 40))}" patternUnits="userSpaceOnUse">${circ(2, 2, Math.max(1, m / 480), fl(ink, 0.28))}</pattern>`;
  const defs = `<defs><radialGradient id="${id}g" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${accent}" stop-opacity="0.24"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>${dots}</defs>`;
  const dotX = wide ? (backSide > 0 ? w * 0.5 : 0) : 0;
  let body = `<rect width="${w}" height="${h}" ${fl(ground)}/>`;
  body += BACKDROP[style](c, backSide);
  if (o.kind !== "spot") body += rect(dotX, 0, wide ? w * 0.5 : w, h * (wide ? 1 : 0.4), 0, `fill="url(#${id}d)"`);
  body += circ(fx, fy, R * 2.1, `fill="url(#${id}g)"`);
  // A calm plate behind the motif clears the backdrop away and gives the picture its negative space
  body += circ(fx, fy, R * 1.22, fl(ground, 0.82)) + circ(fx, fy, R * 1.22, st(ink, hw, 0.12));
  body += `<g transform="translate(${n(fx)} ${n(fy)}) scale(${n(u)})">${MOTIF_DRAW[motif](c, hw / u)}</g>`;
  body += ornaments(c, fx, fy, R * 1.22, o.kind === "spot" ? 3 : o.kind === "card" ? 5 : 8);

  const label = subject ? `Illustration: ${subject}` : "Decorative illustration";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid slice">${defs}${body}</svg>`;
  const ok = cleanSvg(svg);
  return ok.ok ? ok.svg : `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><rect width="${w}" height="${h}" fill="${ground}"/></svg>`;
}

/* ---------- files for a draft ---------- */

const slug = (s: string) => s.toLowerCase().replace(/&amp;/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "art";

/** One art picture as a draft file: images/art-<name>.svg. */
export function illustrationFile(o: IllustrationOptions & { name: string }): DraftFile {
  const { name, ...rest } = o;
  return { path: `images/art-${slug(name)}.svg`, content: illustration(rest) };
}

/** Adds one art SVG per subject to the draft and returns their paths in the same order, ready for <img src="images/art-....svg" alt="...">.
    Names come from the section and subject, so the same input always gives the same files and a second run changes nothing; two subjects that would share a name get -2, -3.
    Styles rotate from slot to slot, so neighbouring pictures on a page never repeat each other's backdrop. */
export function addArt(files: DraftFile[], o: { subjects: { section: string; subject: string; kind?: IllustrationKind }[]; palette: Palette; seed?: string }): { files: DraftFile[]; paths: string[] } {
  const made = new Map<string, DraftFile>(); const used = new Set<string>(); const paths: string[] = [];
  const first = hash(o.seed ?? "");
  o.subjects.forEach((s, i) => {
    const kind: IllustrationKind = s.kind ?? (i === 0 ? "hero" : "feature");
    const base = slug(`${s.section}-${s.subject}`); let name = base, k = 1;
    while (used.has(name)) name = `${base}-${++k}`;
    used.add(name);
    const size = ART_SIZES[kind];
    const f = illustrationFile({ name, kind, subject: s.subject, palette: o.palette, width: size.width, height: size.height, seed: `${o.seed ?? ""}|${s.section}`, style: ILLUSTRATION_STYLES[(first + i) % ILLUSTRATION_STYLES.length] });
    made.set(f.path, f); paths.push(f.path);
  });
  const kept = files.filter((f) => !made.has(f.path));   // an older copy at the same path is replaced, never duplicated
  return { files: [...kept, ...made.values()], paths };
}
