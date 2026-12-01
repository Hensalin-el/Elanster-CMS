import type { DraftFile } from "@/db/schema";

/* COLOUR SWAP. The brand-style panel changes named variables (--primary, --accent ...), which a generated site uses. A site copied from
   Framer or Webflow does not: its colours sit in --token-3f2a... variables, in rgb(...) values and in inline styles, so a change there
   was saved and nothing moved. Here the colours the site REALLY paints with are listed, and one of them is swapped for another
   everywhere it is written (stylesheets, <style> blocks, style attributes, SVG fills), as #abc, #aabbcc or rgb()/rgba() with its alpha kept. */

type RGB = [number, number, number];
const HEX = /#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/gi;
const RGBF = /rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(?:[,/]\s*([\d.]+%?)\s*)?\)/gi;
const hexOf = (c: RGB) => "#" + c.map((n) => n.toString(16).padStart(2, "0")).join("");
const fromHex = (h: string): RGB => { const x = h.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) as RGB; };
const textFiles = (files: DraftFile[]) => files.filter((f) => !f.b64 && /\.(css|html?|svg)$/i.test(f.path) && !/(^|\/)(vendor|js\/kit|css\/kit)/i.test(f.path));
// only where colours are written: CSS text, <style> blocks and style/fill/stroke/color attributes (never inside text or URLs)
const colourZones = (f: DraftFile): string => /\.css$/i.test(f.path) ? f.content : [...f.content.matchAll(/<style[^>]*>([\s\S]*?)<\/style>|\s(?:style|fill|stroke|color|stop-color)\s*=\s*"([^"]*)"/gi)].map((m) => m[1] ?? m[2] ?? "").join("\n");

/** The colours the site paints with, most used first: { hex, count }. Fully transparent values are left out. */
export function siteColours(files: DraftFile[], max = 12): { hex: string; count: number }[] {
  const n = new Map<string, number>();
  const bump = (h: string) => n.set(h, (n.get(h) ?? 0) + 1);
  for (const f of textFiles(files)) {
    const z = colourZones(f);
    for (const m of z.matchAll(HEX)) bump(hexOf(fromHex(m[0])));
    for (const m of z.matchAll(RGBF)) { if (m[4] !== undefined && parseFloat(m[4]) === 0) continue; bump(hexOf([+m[1], +m[2], +m[3]].map((v) => Math.min(255, v)) as RGB)); }
  }
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, max).map(([hex, count]) => ({ hex, count }));
}

/** Swaps one colour for another everywhere it is written. Returns how many places changed. */
export function swapColour(files: DraftFile[], from: string, to: string): { ok: true; files: DraftFile[]; changed: number } | { ok: false; error: string } {
  if (!/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(from) || !/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(to)) return { ok: false, error: "Colours must be written like #1d4ed8." };
  const a = hexOf(fromHex(from)), b = fromHex(to), bHex = hexOf(b);
  if (a === bHex) return { ok: false, error: "That is already the colour." };
  let changed = 0;
  const swapIn = (s: string) => s
    .replace(HEX, (m) => (hexOf(fromHex(m)) === a ? (changed++, bHex) : m))
    .replace(RGBF, (m, r: string, g: string, bl: string, al?: string) => (hexOf([+r, +g, +bl] as RGB) === a ? (changed++, al !== undefined ? `rgba(${b[0]}, ${b[1]}, ${b[2]}, ${al})` : `rgb(${b[0]}, ${b[1]}, ${b[2]})`) : m));
  const out = files.map((f) => {
    if (f.b64 || !textFiles([f]).length) return f;
    const next = /\.css$/i.test(f.path) ? swapIn(f.content)
      : f.content.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/gi, (_m, o: string, body: string, c: string) => o + swapIn(body) + c)
        .replace(/(\s(?:style|fill|stroke|color|stop-color)\s*=\s*")([^"]*)(")/gi, (_m, o: string, body: string, c: string) => o + swapIn(body) + c);
    return next === f.content ? f : { ...f, content: next };
  });
  return changed ? { ok: true, files: out, changed } : { ok: false, error: "That colour was not found on the site." };
}
