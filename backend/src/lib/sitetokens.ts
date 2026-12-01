import type { DraftFile } from "@/db/schema";
import { mergeStyleAttr } from "./elementstyle";

/* Blocks the CMS adds to a page (sections.ts, elements.ts) are styled with a fixed set of colour variable names (--primary, --accent,
   --text, --muted, --border, --surface, --background), each with a plain fallback. A generated site names its variables differently
   (--brand, --clr-orange, --ink ...), so the fallbacks showed: blue check marks on an orange site. siteTokens() reads the variables the
   site really defines and maps each of ours to one of them; bindTokens() puts that mapping on the added block's root element, so the
   block follows the site's own palette (and its dark mode, because it points at the variable, not at a copy of its value). */

const WANT: Record<string, { groups: string[][]; skip?: RegExp }> = {
  primary: { groups: [["primary"], ["brand"], ["accent"], ["orange", "blue", "green", "red", "purple", "teal", "main"], ["cta"]], skip: /hover|light|soft|tint|bg|^on-|-on-|text|dark/ },
  accent: { groups: [["accent"], ["primary"], ["brand"], ["orange", "blue", "green", "red", "teal"]], skip: /hover|light|soft|tint|bg|^on-|-on-|text|dark/ },
  text: { groups: [["text", "ink"], ["foreground", "fg"], ["dark", "black"]], skip: /muted|light|soft|inverse|secondary|subtle|^on-|-on-|hover/ },
  muted: { groups: [["muted"], ["gray", "grey"], ["subtle", "secondary", "meta"]], skip: /bg|background|border|hover|dark/ },
  border: { groups: [["border"], ["line", "divider", "outline", "stroke"]], skip: /dark|hover|focus/ },
  surface: { groups: [["surface"], ["card", "panel"], ["soft", "cream", "alt", "light"]], skip: /dark|hover|text|border/ },
  background: { groups: [["background", "bg"], ["paper", "canvas", "white"]], skip: /alt|soft|surface|card|dark|hover|overlay|primary|accent|brand/ },
};

function pageCss(files: DraftFile[], page: string): string {
  const html = files.find((f) => f.path === page && !f.b64)?.content ?? "";
  const css: string[] = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  const href = html.match(/<link[^>]+rel=["']?stylesheet[^>]*>/gi)?.map((l) => l.match(/href=["']([^"']+)["']/i)?.[1]).filter((h): h is string => !!h && !/^([a-z]+:|\/\/)/i.test(h)) ?? [];
  for (const h of href) {
    const dir = page.includes("/") ? page.slice(0, page.lastIndexOf("/") + 1) : ""; const out: string[] = [];
    for (const s of (dir + h.split(/[?#]/)[0]).split("/")) { if (s === "." || s === "") continue; if (s === "..") out.pop(); else out.push(s); }
    const f = files.find((x) => x.path === out.join("/") && !x.b64); if (f) css.push(f.content);
  }
  return css.join("\n");
}

/* A copied Framer or Webflow site names its colours --token-3f2a... or not at all, so no name can be matched and our fallback blue
   showed. Then the colours the site really paints with are read instead: the page background and text colour (from body, html or
   :root), and its strongest accent (the most used clearly coloured value). The rest is mixed from those. */
type RGB = [number, number, number];
const toRgb = (v: string): RGB | null => {
  const h = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})\b/i);
  if (h) { const x = h[1].length === 3 ? h[1].split("").map((c) => c + c).join("") : h[1]; return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)) as RGB; }
  const r = v.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+%?))?/i); if (!r) return null;
  if (r[4] !== undefined && parseFloat(r[4]) < (r[4].endsWith("%") ? 60 : 0.6)) return null;   // a see-through colour is not a palette colour
  return [+r[1], +r[2], +r[3]];
};
const hex = (c: RGB) => "#" + c.map((n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0")).join("");
const sat = ([r, g, b]: RGB) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; };
const lum = ([r, g, b]: RGB) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
export function paintedTokens(css: string): Record<string, string> {
  const vars = new Map<string, string>(); for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;}{]{1,80})/g)) vars.set(m[1], m[2].trim());
  const val = (v: string): RGB | null => { let x = v.trim(); for (let i = 0; i < 4; i++) { const m = x.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/); if (!m) break; x = (vars.get(m[1]) ?? m[2] ?? "").trim(); } return toRgb(x); };
  const rootProp = (prop: RegExp): RGB | null => { for (const m of css.matchAll(/(?<=^|[};\s])(?:body|html|:root)\s*(?:,[^{]*)?\{([^}]*)\}/g)) { const d = m[1].match(prop); const c = d ? val(d[1]) : null; if (c) return c; } return null; };
  const bg = rootProp(/background(?:-color)?\s*:\s*([^;]+)/i), text = rootProp(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
  const count = new Map<string, number>();
  for (const m of css.matchAll(/(?:background(?:-color)?|color|border(?:-color)?|fill)\s*:\s*([^;}]+)/gi)) {
    const c = val(m[1].trim().split(/\s+(?![^(]*\))/)[0] ?? ""); if (c && sat(c) > 0.35 && lum(c) > 0.08 && lum(c) < 0.92) count.set(hex(c), (count.get(hex(c)) ?? 0) + 1);
  }
  const accent = [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
  const out: Record<string, string> = {};
  if (bg) out["--background"] = hex(bg);
  if (text) out["--text"] = hex(text);
  if (accent) { out["--primary"] = accent; out["--accent"] = accent; }
  const b = out["--background"] ?? "#ffffff", t = out["--text"] ?? "#101828";
  if (bg || text) { out["--surface"] = `color-mix(in srgb, ${t} 5%, ${b})`; out["--muted"] = `color-mix(in srgb, ${t} 64%, ${b})`; out["--border"] = `color-mix(in srgb, ${t} 15%, ${b})`; }
  return out;
}

function definedVars(files: DraftFile[], page: string): string[] {
  const css = pageCss(files, page);
  const names = new Set<string>();
  // Only variables that hold a colour count (a spacing or font variable must never be taken for a colour).
  const NOT_COLOUR = /decoration|height|width|size|spacing|radius|font|shadow|transition|duration|delay|ease|weight|gap|index|opacity|blur|offset|gutter|padding|margin|columns?$/i;
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;}{]{1,80})/g)) if (!NOT_COLOUR.test(m[1]) && /^\s*(#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(|var\(--)/i.test(m[2])) names.add(m[1]);
  return [...names];
}

/** { "--primary": "var(--brand)", ... } for the colour variables our blocks use that the site does not define under that name. */
export function siteTokens(files: DraftFile[], page: string): Record<string, string> {
  const names = definedVars(files, page); const have = new Set(names); const out: Record<string, string> = {};
  for (const [token, { groups, skip }] of Object.entries(WANT)) {
    if (have.has(`--${token}`)) continue;
    let pick: string | undefined;
    for (const g of groups) {
      pick = names.find((n) => { const bare = n.slice(2).toLowerCase(); return !(skip && skip.test(bare)) && g.some((w) => new RegExp(`(^|-)${w}(-|$)`).test(bare)); });
      if (pick) break;
    }
    if (pick) out[`--${token}`] = `var(${pick})`;
  }
  // what no variable name gave away is read from the colours the site really paints with
  const missing = Object.keys(WANT).filter((t) => !have.has(`--${t}`) && !out[`--${t}`]);
  if (missing.length) { const painted = paintedTokens(pageCss(files, page)); for (const t of missing) if (painted[`--${t}`]) out[`--${t}`] = painted[`--${t}`]; }
  return out;
}

/** Puts the mapping on the first (root) element of an added block. */
export function bindTokens(html: string, tokens: Record<string, string>): string {
  if (!Object.keys(tokens).length) return html;
  return html.replace(/^\s*<[a-zA-Z][\w-]*(?:"[^"]*"|'[^']*'|[^'">])*>/, (tag) => mergeStyleAttr(tag, tokens));
}
