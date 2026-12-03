import type { DraftFile } from "@/db/schema";

/* A REFERENCE'S COLOURS MUST NOT LEAK INTO THE CLIENT'S SITE. The reference's page background may be a peach tint (#fff6f3) while the client's
   colour is blue; a writer that copies "the reference's measured colours" then paints pink bands on a blue site. This check reads the light
   backgrounds the site's CSS uses (page, panel and band grounds) and flags a clearly coloured tint whose hue is far from the brand colour's
   hue. Neutral greys, white and tints of the brand itself are fine. Code only. */

type Hsl = { h: number; s: number; l: number };
const hex = (v: string): [number, number, number] | null => {
  const m = v.trim().replace("#", "");
  const f = m.length === 3 ? m.split("").map((c) => c + c).join("") : m.length === 6 ? m : "";
  if (!f || /[^0-9a-f]/i.test(f)) return null;
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
};
export function hsl(v: string): Hsl | null {
  const c = hex(v); if (!c) return null;
  const [r, g, b] = c.map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}
const hueGap = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

/** the brand colour: the client's, else the site's own --accent */
function brandOf(css: string, given?: string): string | null {
  if (given && hsl(given)) return given;
  const m = css.match(/--accent\s*:\s*(#[0-9a-f]{3,6})\b/i); return m ? m[1] : null;
}

// light tinted grounds (hex) in --bg variables and background declarations whose hue is far from the brand hue
export function strayTints(files: DraftFile[], brandColor?: string): { brand: string | null; stray: string[] } {
  const css = files.filter((f) => !f.b64 && /\.css$/i.test(f.path) && !/vendor\//.test(f.path)).map((f) => f.content).join("\n");
  const html = files.filter((f) => !f.b64 && /\.html?$/i.test(f.path)).map((f) => f.content).join("\n");
  const brand = brandOf(css, brandColor); const bh = brand ? hsl(brand) : null;
  if (!bh) return { brand, stray: [] };
  const all = css + "\n" + html;
  const found = new Set<string>();
  for (const m of all.matchAll(/(?:--bg[\w-]*|background(?:-color)?)\s*:\s*(#[0-9a-f]{3,6})\b/gi)) {
    const c = hsl(m[1]); if (!c) continue;
    const tinted = c.l >= 0.88 && c.l < 0.995 && c.s >= 0.35;   // a visible light colour (a peach, mint or lilac band), not white or a grey
    if (tinted && bh.s > 0.15 && hueGap(c.h, bh.h) > 45) found.add(m[1].toLowerCase());
  }
  return { brand, stray: [...found] };
}
