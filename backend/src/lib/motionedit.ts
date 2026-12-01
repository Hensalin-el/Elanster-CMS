import { parseDocument } from "htmlparser2";
import type { AnyNode, Element } from "domhandler";
import type { DraftFile } from "@/db/schema";
import { locate, mergeAttrs } from "./elementstyle";
import { listSections } from "./sectionstyles";

/* Animations a person adds to one element or section of a draft from the editor's Animation panel. No AI, nothing to pay for.
   An animated element carries two attributes in the page's own HTML: data-cms-anim="slide-up" and data-cms-anim-opts='{"duration":600,...}'.
   A page with at least one animation links our small runtime (css/cms-motion.css, js/cms-motion.js); a page that uses a GSAP effect also
   links GSAP + ScrollTrigger, downloaded once into the draft (js/vendor, the same way techcatalog.ts vendors libraries) so the site loads no
   outside script. Without JavaScript, or with reduced motion, every element simply shows. Elements are addressed exactly like the rest of the
   editor: a path (index among element siblings from <body>, plus tag names, see elementstyle.ts locate) or a section index (sectionstyles.ts). */

export type Engine = "css" | "gsap" | "js";
export type Trigger = "load" | "scroll" | "hover" | "loop";
export type MotionOptions = { duration: number; delay: number; easing: string; trigger: Trigger; distance?: number; stagger?: number; once: boolean };
export type Effect = { id: string; engine: Engine; label: string; description: string; triggers: Trigger[]; uses: ("distance" | "stagger")[]; defaults: MotionOptions };
export type Target = { path: number[]; tags: string[] } | { section: number };
export type Applied = { page: string; path: number[]; tags: string[]; tag: string; effect: string; engine: Engine; label: string; where: string; options: MotionOptions };
export type Res = { ok: true; files: DraftFile[]; label: string } | { ok: false; error: string };

const OUT = "cubic-bezier(.22,1,.36,1)";
const E = (id: string, engine: Engine, label: string, description: string, triggers: Trigger[], uses: ("distance" | "stagger")[], d: Partial<MotionOptions> = {}): Effect =>
  ({ id, engine, label, description, triggers, uses, defaults: { duration: 600, delay: 0, easing: OUT, trigger: triggers[0], once: true, ...(uses.includes("distance") ? { distance: 24 } : {}), ...(uses.includes("stagger") ? { stagger: 80 } : {}), ...d } });
const ENTER: Trigger[] = ["scroll", "load"];

export const EFFECTS: Effect[] = [
  E("fade", "css", "Fade in", "Appears softly.", ENTER, []),
  E("slide-up", "css", "Slide up", "Rises into place while fading in.", ENTER, ["distance"]),
  E("slide-left", "css", "Slide in from the right", "Moves left into place.", ENTER, ["distance"], { distance: 32 }),
  E("slide-right", "css", "Slide in from the left", "Moves right into place.", ENTER, ["distance"], { distance: 32 }),
  E("zoom-in", "css", "Zoom in", "Grows slightly into place.", ENTER, []),
  E("blur-in", "css", "Blur in", "Comes into focus.", ENTER, [], { duration: 800 }),
  E("flip", "css", "Flip up", "Tips forward into place, like a card.", ENTER, [], { duration: 800 }),
  E("stagger-children", "css", "One after another", "Each item inside enters in turn (lists, grids, card rows).", ENTER, ["distance", "stagger"], { distance: 20 }),
  E("hover-lift", "css", "Lift on hover", "Rises a little with a soft shadow when pointed at or focused.", ["hover"], ["distance"], { duration: 250, easing: "ease-out", distance: 6 }),
  E("hover-glow", "css", "Glow on hover", "A soft glow in the brand colour when pointed at or focused.", ["hover"], ["distance"], { duration: 250, easing: "ease-out", distance: 12 }),
  E("pulse", "css", "Pulse", "Gently grows and shrinks, over and over. Use sparingly.", ["loop", "scroll"], [], { duration: 1800, easing: "ease-in-out" }),
  E("float", "css", "Float", "Drifts up and down slowly, over and over.", ["loop", "scroll"], ["distance"], { duration: 4000, easing: "ease-in-out", distance: 10 }),
  E("scroll-reveal", "gsap", "Scroll reveal", "Rises into place as it scrolls into view (GSAP).", ENTER, ["distance"], { duration: 900, easing: "power3.out", distance: 40 }),
  E("parallax", "gsap", "Parallax", "Moves slower than the page while scrolling. Best on pictures.", ["scroll"], ["distance"], { duration: 1000, easing: "none", distance: 60 }),
  E("pin-section", "gsap", "Pin while scrolling", "Stays in place for a while as the page scrolls past. Distance is how long it stays.", ["scroll"], ["distance"], { duration: 1000, easing: "none", distance: 600 }),
  E("split-text", "gsap", "Words reveal", "Each word of a heading rises in turn.", ENTER, ["distance", "stagger"], { duration: 800, easing: "power3.out", distance: 24, stagger: 60 }),
  E("marquee", "gsap", "Marquee", "The items scroll sideways in an endless loop (logo rows, word strips).", ["loop"], [], { duration: 20000, easing: "none" }),
  E("counter", "gsap", "Count up", "A number counts up from zero when seen.", ENTER, [], { duration: 1600, easing: "power2.out" }),
  E("scrub-timeline", "gsap", "Scroll-linked steps", "The items inside appear one by one, tied to the scroll position.", ["scroll"], ["distance", "stagger"], { duration: 1000, easing: "none", distance: 30, stagger: 200 }),
  E("typing", "js", "Typing", "The text types out letter by letter.", ENTER, [], { duration: 1500, easing: "linear" }),
  E("scramble", "js", "Scramble", "Letters shuffle, then settle into the real text.", ENTER, [], { duration: 1000, easing: "linear" }),
  E("tilt", "js", "Tilt", "Tilts toward the pointer (cards, pictures). Mouse only.", ["hover"], [], { duration: 300, easing: "ease-out" }),
  E("magnetic", "js", "Magnetic button", "Is pulled a little toward the pointer. Mouse only.", ["hover"], ["distance"], { duration: 300, easing: "ease-out", distance: 10 }),
];
export const EFFECT_IDS = EFFECTS.map((e) => e.id) as [string, ...string[]];
export const ENGINES: { engine: Engine; label: string; note: string }[] = [
  { engine: "css", label: "CSS", note: "Light and fast; built in." },
  { engine: "gsap", label: "GSAP", note: "Scroll-linked effects; adds GSAP (about 70 KB) to pages that use them." },
  { engine: "js", label: "Interactive", note: "Small scripts for text and pointer effects." },
];
const byId = new Map(EFFECTS.map((e) => [e.id, e]));
export const effectById = (id: string) => byId.get(id);

/* ---------------- easing, options ---------------- */
const NUM = "\\s*-?\\d*\\.?\\d+\\s*";
const CSS_EASE = new RegExp(`^(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end|cubic-bezier\\(${NUM},${NUM},${NUM},${NUM}\\)|steps\\(\\s*\\d{1,3}\\s*(,\\s*(jump-start|jump-end|jump-none|jump-both|start|end)\\s*)?\\))$`);
const GSAP_EASE = /^(none|(power[0-4]|back|elastic|bounce|circ|expo|sine|quad|cubic|quart|quint|strong)(\.(in|out|inOut))?(\(\s*\d*\.?\d+(\s*,\s*\d*\.?\d+)?\s*\))?)$/;
/** A CSS timing function or a GSAP ease name. Nothing else reaches the page. */
export const validEasing = (s: string) => s.length <= 80 && (CSS_EASE.test(s.trim()) || GSAP_EASE.test(s.trim()));
const clamp = (v: unknown, lo: number, hi: number, dv: number) => { const n = Number(v); return Number.isFinite(n) ? Math.round(Math.min(hi, Math.max(lo, n))) : dv; };

/** Fills in defaults and checks every value. Options that do not apply to the effect are dropped. */
export function normalizeOptions(effect: Effect, o: Partial<MotionOptions> = {}): { ok: true; options: MotionOptions } | { ok: false; error: string } {
  const d = effect.defaults;
  const trigger = (o.trigger ?? d.trigger) as Trigger;
  if (!effect.triggers.includes(trigger)) return { ok: false, error: `“${effect.label}” cannot start on ${trigger}. Choose: ${effect.triggers.join(" or ")}.` };
  const easing = (o.easing ?? d.easing).trim();
  if (!validEasing(easing)) return { ok: false, error: `“${easing.slice(0, 40)}” is not an easing. Use e.g. ease-out, cubic-bezier(.22,1,.36,1) or power3.out.` };
  const out: MotionOptions = { duration: clamp(o.duration, 50, 60000, d.duration), delay: clamp(o.delay, 0, 10000, d.delay), easing, trigger, once: typeof o.once === "boolean" ? o.once : d.once };
  if (effect.uses.includes("distance")) out.distance = clamp(o.distance, 0, effect.id === "pin-section" ? 3000 : 400, d.distance ?? 24);
  if (effect.uses.includes("stagger")) out.stagger = clamp(o.stagger, 0, 2000, d.stagger ?? 80);
  return { ok: true, options: out };
}

/* ---------------- the reference's motion (theme/motion.json) and the theme's tokens (css/theme.css) ---------------- */
export type Presets = {
  source: string | null; libraries: string[];
  durations: { name: string; ms: number }[]; easings: { name: string; value: string }[];
  effects: { id: string; effect: string; label: string; observed: string; selectorHint?: string; options: MotionOptions }[];
};
const KIND_TO_EFFECT: Record<string, string> = { reveal: "slide-up", stagger: "stagger-children", parallax: "parallax", marquee: "marquee", counter: "counter", typing: "typing", scramble: "scramble", hover: "hover-lift", loop: "float", pin: "pin-section", "split-text": "split-text", other: "fade" };
const textOf = (files: DraftFile[], path: string) => files.find((f) => f.path === path && !f.b64)?.content;
const ms = (n: unknown) => { const v = Number(n); if (!Number.isFinite(v) || v < 0) return null; return Math.round(v > 0 && v <= 10 ? v * 1000 : v); };   // 0.6 (seconds) or 600 (ms)

/** --dur-* and --ease-* custom properties from css/theme.css, if the draft has it. */
export function themeTokens(files: DraftFile[]): { durations: { name: string; ms: number }[]; easings: { name: string; value: string }[] } {
  const css = textOf(files, "css/theme.css") ?? ""; const durations: { name: string; ms: number }[] = []; const easings: { name: string; value: string }[] = [];
  for (const m of css.matchAll(/--dur-([\w-]{1,30})\s*:\s*(\d*\.?\d+)(ms|s)\b/g)) { const v = Math.round(parseFloat(m[2]) * (m[3] === "s" ? 1000 : 1)); if (v > 0 && v <= 60000 && !durations.some((x) => x.name === m[1])) durations.push({ name: m[1], ms: v }); }
  for (const m of css.matchAll(/--ease-([\w-]{1,30})\s*:\s*([^;}{]{1,80})/g)) { const v = m[2].trim(); if (validEasing(v) && !easings.some((x) => x.name === m[1])) easings.push({ name: m[1], value: v }); }
  return { durations, easings };
}

/** Durations, easings and one-click effects from theme/motion.json (written from the reference site), plus the theme's tokens. Null when there are none. */
export function readPresets(files: DraftFile[]): Presets | null {
  const tok = themeTokens(files);
  let raw: Record<string, unknown> | null = null;
  try { const t = textOf(files, "theme/motion.json"); if (t) { const j = JSON.parse(t); if (j && typeof j === "object" && !Array.isArray(j)) raw = j; } } catch { raw = null; }
  const durations = [...tok.durations]; const easings = [...tok.easings];
  const p: Presets = { source: null, libraries: [], durations, easings, effects: [] };
  if (raw) {
    p.source = typeof raw.source === "string" ? raw.source.slice(0, 300) : null;
    p.libraries = Array.isArray(raw.libraries) ? raw.libraries.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 40)).slice(0, 12) : [];
    const dur = (raw.durations ?? {}) as Record<string, unknown>;
    for (const k of ["fast", "base", "slow"]) { const v = ms(dur[k]); if (v && v <= 60000) { const i = durations.findIndex((x) => x.name === k); if (i >= 0) durations[i] = { name: k, ms: v }; else durations.push({ name: k, ms: v }); } }
    const ease = (raw.easings ?? {}) as Record<string, unknown>;
    for (const k of ["standard", "emphasis"]) { const v = typeof ease[k] === "string" ? (ease[k] as string).trim() : ""; if (v && validEasing(v)) { const i = easings.findIndex((x) => x.name === k); if (i >= 0) easings[i] = { name: k, value: v }; else easings.push({ name: k, value: v }); } }
    const list = Array.isArray(raw.effects) ? raw.effects.slice(0, 40) : [];
    for (const r of list) {
      if (!r || typeof r !== "object") continue; const x = r as Record<string, unknown>;
      const kind = typeof x.kind === "string" ? x.kind : "other";
      let id = KIND_TO_EFFECT[kind] ?? "fade"; if (kind === "reveal" && Number(x.distance) === 0) id = "fade";
      const eff = byId.get(id)!;
      const trig = typeof x.trigger === "string" && eff.triggers.includes(x.trigger as Trigger) ? (x.trigger as Trigger) : eff.defaults.trigger;
      const easing = typeof x.easing === "string" && validEasing(x.easing.trim()) ? x.easing.trim() : undefined;
      const n = normalizeOptions(eff, { duration: ms(x.duration) ?? undefined, delay: ms(x.delay) ?? undefined, easing, trigger: trig, distance: typeof x.distance === "number" ? x.distance : undefined });
      if (!n.ok) continue;
      p.effects.push({ id: String(x.id ?? id).slice(0, 60), effect: id, label: `${eff.label}${typeof x.selectorHint === "string" && x.selectorHint ? ` (${x.selectorHint.slice(0, 40)})` : ""}`, observed: typeof x.observed === "string" ? x.observed.slice(0, 200) : "", selectorHint: typeof x.selectorHint === "string" ? x.selectorHint.slice(0, 80) : undefined, options: n.options });
    }
  }
  if (!p.source && !p.effects.length && !durations.length && !easings.length) return null;
  return p;
}

/** The catalogue with the theme's own --dur-base / --ease-standard (or the reference's) as defaults for entrances. */
export function catalogue(files: DraftFile[]): Effect[] {
  const p = readPresets(files);
  const dur = p?.durations.find((x) => x.name === "base")?.ms;
  const ease = (p?.easings.find((x) => x.name === "standard") ?? p?.easings[0])?.value;
  return EFFECTS.map((e) => {
    const entrance = e.triggers.includes("scroll") && e.defaults.duration <= 1200 && e.defaults.easing !== "none" && e.defaults.easing !== "linear";
    if (!entrance) return e;
    return { ...e, defaults: { ...e.defaults, ...(dur ? { duration: dur } : {}), ...(ease ? { easing: ease } : {}) } };
  });
}

/* ---------------- the page's HTML ---------------- */
const isEl = (n: AnyNode): n is Element => n.type === "tag" || n.type === "script" || n.type === "style";
const startOfNode = (n: AnyNode) => (n as unknown as { startIndex: number | null }).startIndex;
const SKIP_KIDS = new Set(["script", "style", "template", "noscript", "link", "meta", "br"]);
const bodyOf = (html: string) => { const doc = parseDocument(html, { withStartIndices: true, withEndIndices: true }); return (function find(ns: AnyNode[]): Element | null { for (const n of ns) { if (!isEl(n)) continue; if (n.name === "body") return n; const f = find(n.children); if (f) return f; } return null; })(doc.children); };
/** Where an opening tag ends (the ">"), skipping quoted attribute values. */
function openEndAt(html: string, start: number): number { let q = "", i = start; for (; i < html.length; i++) { const ch = html[i]; if (q) { if (ch === q) q = ""; } else if (ch === '"' || ch === "'") q = ch; else if (ch === ">") return i; } return -1; }
function findByStart(root: Element, start: number): Element | null { if (startOfNode(root) === start) return root; for (const c of root.children) if (isEl(c)) { const f = findByStart(c, start); if (f) return f; } return null; }
const isPage = (f: DraftFile) => !f.b64 && /\.html?$/i.test(f.path);

function startOf(html: string, t: Target): number | null {
  if ("section" in t) return listSections(html)[t.section]?.start ?? null;
  return locate(html, t.path, t.tags)?.start ?? null;
}
const FRIENDLY: Record<string, string> = { h1: "heading", h2: "heading", h3: "heading", h4: "heading", h5: "heading", h6: "heading", p: "text", span: "text", img: "picture", picture: "picture", figure: "picture", a: "link", button: "button", ul: "list", ol: "list", li: "list item", svg: "icon", video: "video", iframe: "video", form: "form", header: "header", footer: "footer", nav: "menu", section: "section", article: "block", div: "block", blockquote: "quote" };
/** "heading in “Our story”", for History labels and the panel's list. */
export function describe(html: string, start: number): string {
  const tag = /^<([a-zA-Z][\w-]*)/.exec(html.slice(start, start + 40))?.[1]?.toLowerCase() ?? "element";
  const secs = listSections(html); const own = secs.find((s) => s.start === start); if (own) return `the “${own.label}” section`;
  const in_ = secs.find((s) => s.start <= start && start < s.end);
  return `${FRIENDLY[tag] ?? tag}${in_ ? ` in “${in_.label}”` : ""}`;
}

const ANIM = "data-cms-anim", OPTS = "data-cms-anim-opts";
type Edit = { start: number; attrs: Record<string, string> };
function edit(html: string, edits: Edit[]): string {
  let out = html;
  for (const e of [...edits].sort((a, b) => b.start - a.start)) {
    const end = openEndAt(out, e.start); if (end < 0) continue;
    out = out.slice(0, e.start) + mergeAttrs(out.slice(e.start, end + 1), e.attrs) + out.slice(end + 1);
  }
  return out;
}
const mark = (id: string, o: MotionOptions): Record<string, string> => ({ [ANIM]: id, [OPTS]: JSON.stringify(o) });

/** Every animated element on one page, with its editor address. */
function marked(html: string): { el: Element; path: number[]; tags: string[] }[] {
  const body = bodyOf(html); if (!body) return [];
  const out: { el: Element; path: number[]; tags: string[] }[] = [];
  (function walk(el: Element, path: number[], tags: string[]) {
    el.children.filter(isEl).forEach((c, i) => { const p = [...path, i], t = [...tags, c.name]; if (c.attribs[ANIM] !== undefined) out.push({ el: c, path: p, tags: t }); walk(c, p, t); });
  })(body, [], []);
  return out;
}
const parseOpts = (s: string | undefined, eff: Effect): MotionOptions => { try { const n = normalizeOptions(eff, JSON.parse(s ?? "{}")); return n.ok ? n.options : eff.defaults; } catch { return eff.defaults; } };

/** All animations in the draft (every page). Unknown effect names (written by hand) are listed as they are, so they can be removed. */
export function list(files: DraftFile[]): Applied[] {
  const out: Applied[] = [];
  for (const f of files.filter(isPage)) for (const m of marked(f.content)) {
    const id = m.el.attribs[ANIM] ?? ""; const eff = byId.get(id); const st = startOfNode(m.el) ?? 0;
    out.push({ page: f.path, path: m.path, tags: m.tags, tag: m.el.name, effect: id, engine: eff?.engine ?? "css", label: eff?.label ?? id, where: describe(f.content, st), options: eff ? parseOpts(m.el.attribs[OPTS], eff) : ({} as MotionOptions) });
  }
  return out;
}

/* ---------------- runtime files and tags ---------------- */
export const RUNTIME_CSS_PATH = "css/cms-motion.css", RUNTIME_JS_PATH = "js/cms-motion.js";
export const GSAP_FILES = ["js/vendor/gsap.min.js", "js/vendor/ScrollTrigger.min.js"];
const OWN_LINK = /[ \t]*<link\b[^>]*\sdata-cms-motion(?=[\s>=/])[^>]*>[ \t]*\r?\n?/gi;
const OWN_SCRIPT = /[ \t]*<script\b[^>]*\sdata-cms-motion(?=[\s>=])[^>]*>[\s\S]*?<\/script>[ \t]*\r?\n?/gi;
const SITE_GSAP = /<script\b[^>]*\ssrc\s*=\s*["'][^"']*\bgsap(?:\.min)?\.js/i, SITE_ST = /<script\b[^>]*\ssrc\s*=\s*["'][^"']*\bScrollTrigger(?:\.min)?\.js/i;
/** Runs in <head> before anything paints: lets the CSS hide not-yet-animated elements. Never for reduced motion; undone after 3 s if the runtime did not start. */
const HEAD_SNIPPET = `(function(h){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;h.classList.add('cms-m');setTimeout(function(){if(!h.classList.contains('cms-m-run'))h.classList.remove('cms-m');},3000);}catch(e){}})(document.documentElement);`;
const stripOwn = (html: string) => html.replace(OWN_SCRIPT, "").replace(OWN_LINK, "");
/** True when a page already loads GSAP itself (not through us). */
export const pageHasOwnGsap = (html: string) => SITE_GSAP.test(stripOwn(html)) && SITE_ST.test(stripOwn(html));

/** Adds or removes our tags on one page so they match what the page uses. The site's own tags are never touched. */
function syncPage(html: string, page: string, files: DraftFile[]): string {
  const used = marked(html).map((m) => byId.get(m.el.attribs[ANIM] ?? ""));
  let out = stripOwn(html);
  if (!used.length) return out;
  const pre = "../".repeat(page.split("/").length - 1);
  const head = `<link rel="stylesheet" href="${pre}${RUNTIME_CSS_PATH}" data-cms-motion>\n<script data-cms-motion>${HEAD_SNIPPET}</script>\n`;
  const gsapNeeded = used.some((e) => e?.engine === "gsap");
  const libs = gsapNeeded && !(SITE_GSAP.test(out) && SITE_ST.test(out)) && GSAP_FILES.every((p) => files.some((f) => f.path === p))
    ? GSAP_FILES.filter((p, i) => !(i === 0 ? SITE_GSAP : SITE_ST).test(out)).map((p) => `<script src="${pre}${p}" defer data-cms-motion></script>\n`).join("") : "";
  const body = `${libs}<script src="${pre}${RUNTIME_JS_PATH}" defer data-cms-motion></script>\n`;
  const hi = out.search(/<\/head\s*>/i);
  out = hi >= 0 ? out.slice(0, hi) + head + out.slice(hi) : head + out;
  const bi = out.search(/<\/body\s*>(?![\s\S]*<\/body\s*>)/i);
  out = bi >= 0 ? out.slice(0, bi) + body + out.slice(bi) : out + "\n" + body;
  return out;
}

/** Brings every page's tags and the runtime files in line with the animations in the pages. */
export function syncRuntime(files: DraftFile[], pages?: string[]): DraftFile[] {
  let next = files.map((f) => (isPage(f) && (!pages || pages.includes(f.path)) ? { ...f, content: syncPage(f.content, f.path, files) } : f));
  const any = next.some((f) => isPage(f) && marked(f.content).length > 0);
  next = next.filter((f) => f.path !== RUNTIME_CSS_PATH && f.path !== RUNTIME_JS_PATH);
  if (any) next.push({ path: RUNTIME_CSS_PATH, content: RUNTIME_CSS }, { path: RUNTIME_JS_PATH, content: RUNTIME_JS });
  // Our vendored GSAP goes when no page links it any more (a site that links it itself keeps it).
  const htmlAll = next.filter(isPage).map((f) => f.content).join("\n");
  if (!/vendor\/gsap\.min\.js/.test(htmlAll) && !/vendor\/ScrollTrigger\.min\.js/.test(htmlAll) && !next.some((f) => /\.js$/i.test(f.path) && !GSAP_FILES.includes(f.path) && /\bgsap\b/.test(f.content) && f.path !== RUNTIME_JS_PATH))
    next = next.filter((f) => !GSAP_FILES.includes(f.path));
  return next;
}

/** Whether applying `effectId` needs GSAP downloaded into the draft first. */
export function needsGsapDownload(files: DraftFile[], page: string, effectId: string): boolean {
  if (byId.get(effectId)?.engine !== "gsap") return false;
  if (GSAP_FILES.every((p) => files.some((f) => f.path === p))) return false;
  const html = textOf(files, page) ?? ""; return !pageHasOwnGsap(html);
}

/* ---------------- apply / remove ---------------- */
const withPage = (files: DraftFile[], page: string) => files.find((x) => x.path === page && isPage(x));

/** Marks the target (or, with `children`, each item inside it in turn) with the effect and makes sure the runtime is linked. */
export function apply(files: DraftFile[], page: string, target: Target, effectId: string, options: Partial<MotionOptions> = {}, o: { children?: boolean } = {}): Res {
  const eff = byId.get(effectId); if (!eff) return { ok: false, error: "That animation does not exist." };
  const f = withPage(files, page); if (!f) return { ok: false, error: "That page was not found." };
  const n = normalizeOptions(eff, options); if (!n.ok) return n;
  const start = startOf(f.content, target); if (start === null) return { ok: false, error: "That part of the page could not be found any more. Click it again." };
  const where = describe(f.content, start);
  let html: string;
  if (o.children && eff.id !== "stagger-children" && eff.id !== "scrub-timeline") {
    const body = bodyOf(f.content); let el = body ? findByStart(body, start) : null; if (!el) return { ok: false, error: "That part of the page could not be found any more. Click it again." };
    const kidsOf = (e: Element) => e.children.filter(isEl).filter((c) => !SKIP_KIDS.has(c.name));
    for (let d = 0; d < 3 && kidsOf(el).length === 1; d++) el = kidsOf(el)[0];   // skip a lone wrapper (.container)
    const kids = kidsOf(el).slice(0, 40); if (!kids.length) return { ok: false, error: "There is nothing inside this to animate." };
    const step = clamp(options.stagger, 0, 2000, n.options.stagger ?? 80);
    html = edit(f.content, kids.map((k, i) => ({ start: startOfNode(k)!, attrs: mark(eff.id, { ...n.options, delay: Math.min(10000, n.options.delay + (eff.triggers.includes("hover") ? 0 : i * step)) }) })));
  } else html = edit(f.content, [{ start, attrs: mark(eff.id, n.options) }]);
  const next = syncRuntime(files.map((x) => (x === f ? { ...x, content: html } : x)), [page]);
  return { ok: true, files: next, label: `Animation: ${eff.label.toLowerCase()} on ${o.children ? "the items in " : ""}${where}` };
}

/** "Animate the whole site": every section on every page that has no animation yet gets one entrance effect, its items in turn.
    Headers, footers and sections that already move (editor or kit animation) are left alone. */
export function animateSite(files: DraftFile[], effect = "slide-up"): { files: DraftFile[]; count: number } {
  let out = files; let count = 0;
  const pageOf = (p: string) => out.find((f) => f.path === p)!.content;
  for (const p of files.filter((f) => /\.html?$/i.test(f.path) && !f.b64).map((f) => f.path)) {
    const n = listSections(pageOf(p)).length;
    for (let i = 0; i < n; i++) {
      const cur = listSections(pageOf(p))[i]; if (!cur || cur.kind === "header" || cur.kind === "footer") continue;
      if (/data-cms-anim|data-reveal|data-stagger|data-mask|data-words/.test(pageOf(p).slice(cur.start, cur.end))) continue;
      const r = apply(out, p, { section: i }, effect, { trigger: "scroll", distance: 28, stagger: 90, once: true }, { children: true });
      if (r.ok) { out = r.files; count++; }
    }
  }
  return { files: out, count };
}

/** Removes the animation from the target and from everything inside it; the runtime goes when nothing uses it. */
export function remove(files: DraftFile[], page: string, target: Target): Res {
  const f = withPage(files, page); if (!f) return { ok: false, error: "That page was not found." };
  const start = startOf(f.content, target); if (start === null) return { ok: false, error: "That part of the page could not be found any more. Click it again." };
  const body = bodyOf(f.content); const el = body ? findByStart(body, start) : null; if (!el) return { ok: false, error: "That part of the page could not be found any more. Click it again." };
  const hits: number[] = [];
  (function walk(e: Element) { if (e.attribs[ANIM] !== undefined || e.attribs[OPTS] !== undefined) hits.push(startOfNode(e)!); e.children.filter(isEl).forEach(walk); })(el);
  if (!hits.length) return { ok: false, error: "There is no animation here to remove." };
  const html = edit(f.content, hits.map((s) => ({ start: s, attrs: { [ANIM]: "", [OPTS]: "" } })));
  const next = syncRuntime(files.map((x) => (x === f ? { ...x, content: html } : x)), [page]);
  return { ok: true, files: next, label: `Animation removed from ${describe(f.content, start)}` };
}

/* ---------------- the runtime (written into the draft) ---------------- */
const ENTRANCES = ["fade", "slide-up", "slide-left", "slide-right", "zoom-in", "blur-in", "flip"];
const sel = (ids: string[], suffix = "") => ids.map((i) => `html.cms-m [data-cms-anim=${i}]${suffix}`).join(",");
export const RUNTIME_CSS = `/* Animations added in the CMS editor (data-cms-anim). Only opacity, transform and filter change, so nothing on the page moves its neighbours. */
${sel([...ENTRANCES, "scroll-reveal", "split-text", "typing", "scramble"])},${sel(["stagger-children", "scrub-timeline"], ">*")}{opacity:0}
${sel([...ENTRANCES])},html.cms-m .cms-fb[data-cms-anim],html.cms-m [data-cms-anim=stagger-children]>*,html.cms-m .cms-fb[data-cms-anim=scrub-timeline]>*{transition:opacity var(--cms-dur,.6s) var(--cms-ease,ease) var(--cms-delay,0s),transform var(--cms-dur,.6s) var(--cms-ease,ease) var(--cms-delay,0s),filter var(--cms-dur,.6s) var(--cms-ease,ease) var(--cms-delay,0s)}
${sel(["slide-up"])},html.cms-m .cms-fb[data-cms-anim=scroll-reveal],html.cms-m [data-cms-anim=stagger-children]>*,html.cms-m .cms-fb[data-cms-anim=scrub-timeline]>*{transform:translate3d(0,var(--cms-dist,24px),0)}
${sel(["slide-left"])}{transform:translate3d(var(--cms-dist,32px),0,0)}
${sel(["slide-right"])}{transform:translate3d(calc(-1 * var(--cms-dist,32px)),0,0)}
${sel(["zoom-in"])}{transform:scale(.92)}
${sel(["blur-in"])}{filter:blur(10px)}
${sel(["flip"])}{transform:perspective(900px) rotateX(-28deg);transform-origin:50% 0}
html.cms-m [data-cms-anim].cms-in,html.cms-m [data-cms-anim].cms-in>*,html.cms-m [data-cms-anim].cms-ready{opacity:1;transform:none;filter:none}
[data-cms-anim=marquee]{overflow:hidden}.cms-loop{display:flex;width:max-content}.cms-track{display:flex;flex:none;align-items:center}.cms-w{display:inline-block}
@media (prefers-reduced-motion:no-preference){
[data-cms-anim=hover-lift],[data-cms-anim=hover-glow]{transition:transform var(--cms-dur,.25s) var(--cms-ease,ease-out),box-shadow var(--cms-dur,.25s) var(--cms-ease,ease-out)}
[data-cms-anim=hover-lift]:hover,[data-cms-anim=hover-lift]:focus-visible{transform:translate3d(0,calc(-1 * var(--cms-dist,6px)),0);box-shadow:0 calc(var(--cms-dist,6px) * 2) calc(var(--cms-dist,6px) * 4) rgba(0,0,0,.14)}
[data-cms-anim=hover-glow]:hover,[data-cms-anim=hover-glow]:focus-visible{box-shadow:0 0 0 1px color-mix(in srgb,var(--accent,#2563eb) 45%,transparent),0 0 calc(var(--cms-dist,12px) * 2) color-mix(in srgb,var(--accent,#2563eb) 45%,transparent)}
[data-cms-anim=pulse].cms-run{animation:cms-pulse var(--cms-dur,1.8s) var(--cms-ease,ease-in-out) var(--cms-delay,0s) infinite}
[data-cms-anim=float].cms-run{animation:cms-float var(--cms-dur,4s) var(--cms-ease,ease-in-out) var(--cms-delay,0s) infinite}
.cms-fb[data-cms-anim=marquee] .cms-loop{animation:cms-marquee var(--cms-dur,20s) linear infinite}.cms-fb[data-cms-anim=marquee]:hover .cms-loop{animation-play-state:paused}
[data-cms-anim=tilt],[data-cms-anim=magnetic]{transition:transform var(--cms-dur,.3s) var(--cms-ease,ease-out)}
}
@keyframes cms-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
@keyframes cms-float{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(0,calc(-1 * var(--cms-dist,10px)),0)}}
@keyframes cms-marquee{to{transform:translate3d(-50%,0,0)}}
@media (prefers-reduced-motion:reduce){[data-cms-anim],[data-cms-anim]>*,.cms-loop{animation:none!important;transition:none!important}html.cms-m [data-cms-anim],html.cms-m [data-cms-anim]>*{opacity:1!important;transform:none!important;filter:none!important}}
`;

/* Plain ES5, no eval, no innerHTML. Starts after deferred scripts (GSAP) ran. A GSAP effect without GSAP falls back to a CSS version.
   Text effects put the original text back when they finish. Inside the CMS preview it also answers {cmsMotion:"replay"} and
   {cmsMotion:"preview", path, tags, effect, opts} so the editor can show an effect before it is saved. */
export const RUNTIME_JS = String.raw`(function(){'use strict';
var w=window,d=document,h=d.documentElement,rm=!!(w.matchMedia&&w.matchMedia('(prefers-reduced-motion: reduce)').matches),IO=('IntersectionObserver' in w),reg=[];
var raf=w.requestAnimationFrame?function(f){w.requestAnimationFrame(f);}:function(f){setTimeout(f,16);};
var EZ={'none':'linear','linear':'linear','power1.out':'cubic-bezier(.25,.46,.45,.94)','power2.out':'cubic-bezier(.22,.61,.36,1)','power3.out':'cubic-bezier(.22,1,.36,1)','power4.out':'cubic-bezier(.16,1,.3,1)','expo.out':'cubic-bezier(.19,1,.22,1)','back.out':'cubic-bezier(.34,1.56,.64,1)','power1.in':'cubic-bezier(.55,.085,.68,.53)','power2.in':'cubic-bezier(.55,.055,.675,.19)','power3.in':'cubic-bezier(.895,.03,.685,.22)','power1.inOut':'cubic-bezier(.455,.03,.515,.955)','power2.inOut':'cubic-bezier(.645,.045,.355,1)','power3.inOut':'cubic-bezier(.77,0,.175,1)','sine.inOut':'cubic-bezier(.37,0,.63,1)'};
var GZ={'ease':'power1.inOut','ease-in':'power2.in','ease-out':'power2.out','ease-in-out':'power2.inOut','linear':'none'};
function cssEase(e){if(!e)return 'cubic-bezier(.22,1,.36,1)';if(EZ[e])return EZ[e];if(/^(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end|cubic-bezier\(|steps\()/.test(e))return e;var b=e.split('(')[0];return EZ[b]||EZ[b.split('.')[0]+'.out']||'cubic-bezier(.22,1,.36,1)';}
function gsEase(e){if(!e)return 'power3.out';if(GZ[e])return GZ[e];if(/^(cubic-bezier|steps|step-)/.test(e))return 'power3.out';return e;}
function num(v,dv,lo,hi){v=Number(v);return isFinite(v)?Math.min(hi,Math.max(lo,v)):dv;}
function opts(el){var o={};try{o=JSON.parse(el.getAttribute('data-cms-anim-opts')||'{}')||{};}catch(x){o={};}return{duration:num(o.duration,600,0,60000),delay:num(o.delay,0,0,10000),easing:typeof o.easing==='string'?o.easing:'',trigger:typeof o.trigger==='string'?o.trigger:'scroll',distance:num(o.distance,24,0,3000),stagger:num(o.stagger,80,0,2000),once:o.once!==false};}
function vars(el,o){var s=el.style;s.setProperty('--cms-dur',o.duration+'ms');s.setProperty('--cms-delay',o.delay+'ms');s.setProperty('--cms-ease',cssEase(o.easing));s.setProperty('--cms-dist',o.distance+'px');}
function kids(el){var out=[];for(var i=0;i<el.children.length;i++){var t=el.children[i].tagName;if(!/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(t))out.push(el.children[i]);}return out;}
function watch(el,o,on,off){if(o.trigger==='load'||o.trigger==='loop'||!IO){on();return;}var io=new w.IntersectionObserver(function(es){for(var i=0;i<es.length;i++){if(es[i].isIntersecting){on();if(o.once)io.unobserve(el);}else if(!o.once&&off)off();}},{threshold:0.15,rootMargin:'0px 0px -8% 0px'});io.observe(el);}
function seen(el,on,off){if(!IO){on();return;}var io=new w.IntersectionObserver(function(es){for(var i=0;i<es.length;i++){if(es[i].isIntersecting)on();else if(off)off();}},{threshold:0});io.observe(el);}
function show(el){raf(function(){raf(function(){el.classList.add('cms-in');});});}
function enter(el,o){vars(el,o);watch(el,o,function(){show(el);},function(){el.classList.remove('cms-in');});return function(){el.classList.remove('cms-in');void el.offsetWidth;show(el);};}
function staggered(el,o){vars(el,o);var k=kids(el);for(var i=0;i<k.length;i++)k[i].style.transitionDelay=(o.delay+i*o.stagger)+'ms';return enter(el,o);}
function fallback(el,o){el.classList.add('cms-fb');return enter(el,o);}
function words(el){var orig=[].slice.call(el.childNodes),c=el.cloneNode(true),ws=[];(function walk(n){var ch=[].slice.call(n.childNodes);for(var i=0;i<ch.length;i++){var x=ch[i];if(x.nodeType===3){var parts=x.nodeValue.split(/(\s+)/),f=d.createDocumentFragment();for(var j=0;j<parts.length;j++){if(!parts[j])continue;if(/^\s+$/.test(parts[j]))f.appendChild(d.createTextNode(parts[j]));else{var s=d.createElement('span');s.className='cms-w';s.textContent=parts[j];ws.push(s);f.appendChild(s);}}n.replaceChild(f,x);}else if(x.nodeType===1)walk(x);}})(c);
 return{words:ws,swap:function(){while(el.firstChild)el.removeChild(el.firstChild);while(c.firstChild)el.appendChild(c.firstChild);},restore:function(){while(el.firstChild)el.removeChild(el.firstChild);for(var i=0;i<orig.length;i++)el.appendChild(orig[i]);}};}
function plain(el){return el.children.length===0&&/\S/.test(el.textContent||'');}
function typeText(el,o,scramble){if(!plain(el))return fallback(el,o);var full=el.textContent,a=d.createElement('span'),b=d.createElement('span'),t=0;b.style.visibility='hidden';
 function reset(){t++;el.setAttribute('aria-label',full);a.setAttribute('aria-hidden','true');b.setAttribute('aria-hidden','true');a.textContent='';b.textContent=full;while(el.firstChild)el.removeChild(el.firstChild);el.appendChild(a);el.appendChild(b);el.classList.add('cms-ready');}
 function done(){el.textContent=full;el.removeAttribute('aria-label');}
 function play(){reset();var my=t,t0=null,G='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';setTimeout(function(){raf(function f(now){if(my!==t)return;if(t0===null)t0=now;var p=Math.min(1,(now-t0)/Math.max(1,o.duration)),n=Math.round(p*full.length);
  if(scramble){var s='';for(var i=n;i<full.length;i++)s+=/\s/.test(full[i])?full[i]:G[Math.floor(Math.random()*G.length)];a.textContent=full.slice(0,n)+s;b.textContent='';}else{a.textContent=full.slice(0,n);b.textContent=full.slice(n);}
  if(p<1)raf(f);else done();});},o.delay);}
 reset();watch(el,o,play);return play;}
function counter(el,o,G){var raw=el.textContent||'',m=raw.match(/[0-9][0-9,.]*/);if(!m||el.children.length)return fallback(el,o);var n=parseFloat(m[0].replace(/,/g,'')),dec=(m[0].split('.')[1]||'').length,pre=raw.slice(0,m.index),post=raw.slice(m.index+m[0].length),t=0;
 function put(v){el.textContent=pre+(dec?v.toFixed(dec):Math.round(v).toLocaleString('en-US'))+post;}
 function play(){var my=++t;el.setAttribute('aria-label',raw);if(G){var s={v:0};G.to(s,{v:n,duration:o.duration/1000,delay:o.delay/1000,ease:gsEase(o.easing),onUpdate:function(){if(my===t)put(s.v);},onComplete:function(){el.textContent=raw;el.removeAttribute('aria-label');}});return;}
  var t0=null;setTimeout(function(){raf(function f(now){if(my!==t)return;if(t0===null)t0=now;var p=Math.min(1,(now-t0)/Math.max(1,o.duration));put(n*(1-Math.pow(1-p,3)));if(p<1)raf(f);else{el.textContent=raw;el.removeAttribute('aria-label');}});},o.delay);}
 put(0);watch(el,o,play);return play;}
function marquee(el,o,G){var k=kids(el);if(!k.length||el.getAttribute('data-cms-ready'))return null;el.setAttribute('data-cms-ready','1');vars(el,o);var g=w.getComputedStyle?w.getComputedStyle(el).columnGap:'';if(!g||g==='normal'||g==='0px')g='2rem';
 var tr=d.createElement('div');tr.className='cms-track';tr.style.gap=g;tr.style.paddingRight=g;for(var i=0;i<k.length;i++)tr.appendChild(k[i]);var c=tr.cloneNode(true);c.setAttribute('aria-hidden','true');var lp=d.createElement('div');lp.className='cms-loop';lp.appendChild(tr);lp.appendChild(c);el.appendChild(lp);
 if(G){var tw=G.to(lp,{xPercent:-50,repeat:-1,ease:'none',duration:o.duration/1000});el.addEventListener('mouseenter',function(){tw.pause();});el.addEventListener('mouseleave',function(){tw.play();});return null;}el.classList.add('cms-fb');return null;}
function pointer(el,o,magnet){vars(el,o);el.addEventListener('pointermove',function(e){if(e.pointerType&&e.pointerType!=='mouse')return;var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-0.5,y=(e.clientY-r.top)/r.height-0.5;
 el.style.transform=magnet?'translate3d('+(x*2*o.distance).toFixed(1)+'px,'+(y*2*o.distance).toFixed(1)+'px,0)':'perspective(800px) rotateX('+(-y*8).toFixed(2)+'deg) rotateY('+(x*8).toFixed(2)+'deg)';});
 el.addEventListener('pointerleave',function(){el.style.transform='';});return null;}
function loop(el,o){vars(el,o);if(o.trigger==='loop')el.classList.add('cms-run');else seen(el,function(){el.classList.add('cms-run');},function(){el.classList.remove('cms-run');});return function(){el.classList.remove('cms-run');void el.offsetWidth;el.classList.add('cms-run');};}
function parallaxFb(el,o){var busy=false;function upd(){busy=false;var r=el.getBoundingClientRect(),vh=w.innerHeight||800,p=(r.top+r.height/2-vh/2)/vh;el.style.transform='translate3d(0,'+(p*-o.distance).toFixed(1)+'px,0)';}w.addEventListener('scroll',function(){if(!busy){busy=true;raf(upd);}},{passive:true});upd();return null;}
function setup(el){var id=el.getAttribute('data-cms-anim'),o=opts(el),G=w.gsap,ST=w.ScrollTrigger,gs=!!(G&&ST);
 if(rm){el.classList.add('cms-in');return null;}
 var st=function(extra){var s={trigger:el,start:'top 85%',toggleActions:o.once?'play none none none':'play none none reverse'};for(var k in extra)s[k]=extra[k];return s;};
 switch(id){
  case 'fade':case 'slide-up':case 'slide-left':case 'slide-right':case 'zoom-in':case 'blur-in':case 'flip':return enter(el,o);
  case 'stagger-children':return staggered(el,o);
  case 'hover-lift':case 'hover-glow':vars(el,o);return null;
  case 'pulse':case 'float':return loop(el,o);
  case 'typing':return typeText(el,o,false);
  case 'scramble':return typeText(el,o,true);
  case 'tilt':return pointer(el,o,false);
  case 'magnetic':return pointer(el,o,true);
  case 'counter':return counter(el,o,gs?G:null);
  case 'marquee':return marquee(el,o,gs?G:null);
  case 'scroll-reveal':if(!gs)return fallback(el,o);var tw=G.fromTo(el,{autoAlpha:0,y:o.distance},{autoAlpha:1,y:0,duration:o.duration/1000,delay:o.delay/1000,ease:gsEase(o.easing),scrollTrigger:o.trigger==='load'?undefined:st({})});return function(){tw.restart(true);};
  case 'split-text':if(!gs)return fallback(el,o);var sp=words(el);sp.swap();el.setAttribute('aria-label',(el.textContent||'').replace(/\s+/g,' ').trim());el.classList.add('cms-ready');
   var tl=G.fromTo(sp.words,{autoAlpha:0,y:o.distance},{autoAlpha:1,y:0,duration:o.duration/1000,delay:o.delay/1000,stagger:o.stagger/1000,ease:gsEase(o.easing),scrollTrigger:o.trigger==='load'?undefined:st({}),onComplete:function(){if(o.once){sp.restore();el.removeAttribute('aria-label');}}});return function(){tl.restart(true);};
  case 'parallax':if(!gs)return parallaxFb(el,o);G.fromTo(el,{y:o.distance/2},{y:-o.distance/2,ease:'none',scrollTrigger:{trigger:el,start:'top bottom',end:'bottom top',scrub:true}});return null;
  case 'pin-section':if(!gs)return null;ST.create({trigger:el,start:'top top',end:'+='+o.distance,pin:true});return null;
  case 'scrub-timeline':if(!gs){el.classList.add('cms-fb');return staggered(el,o);}var k=kids(el);if(!k.length)return null;G.timeline({scrollTrigger:{trigger:el,start:'top 80%',end:'bottom 55%',scrub:true}}).fromTo(k,{autoAlpha:0,y:o.distance},{autoAlpha:1,y:0,stagger:o.stagger/1000,ease:gsEase(o.easing)});return null;
 }
 el.classList.add('cms-in');return null;}
function init(el){try{var p=setup(el);reg.push({el:el,play:p});}catch(e){el.classList.add('cms-in');}}
function byPath(path,tags){var el=d.body;for(var i=0;i<path.length;i++){var n=0,c=null;for(var j=0;j<el.children.length;j++){var x=el.children[j];if(x.id==='el-sel-box'||x.id==='el-add-ui')continue;if(n===path[i]){c=x;break;}n++;}if(!c||c.tagName.toLowerCase()!==tags[i])return null;el=c;}return el;}
function onMsg(e){var m=e&&e.data;if(!m||typeof m!=='object'||!m.cmsMotion)return;
 if(m.cmsMotion==='replay'){for(var i=0;i<reg.length;i++)if(reg[i].play)reg[i].play();return;}
 if(m.cmsMotion!=='preview'||typeof m.effect!=='string'||!/^[a-z-]{1,40}$/.test(m.effect))return;
 var el=typeof m.section==='number'?d.querySelector('[data-el-sec="'+Math.floor(m.section)+'"]'):(m.path&&m.tags?byPath(m.path,m.tags):null);if(!el)return;
 var o={};try{o=JSON.parse(JSON.stringify(m.opts||{}))||{};}catch(x){o={};}o.trigger=(o.trigger==='hover'||o.trigger==='loop')?o.trigger:'load';o.once=true;
 var list=[el];if(m.children&&m.effect!=='stagger-children'&&m.effect!=='scrub-timeline'){var c=el;for(var k=0;k<3&&kids(c).length===1;k++)c=kids(c)[0];list=kids(c).slice(0,40);}
 h.classList.add('cms-m');for(var i=0;i<list.length;i++){var t=list[i],oi={};for(var q in o)oi[q]=o[q];if(list.length>1&&o.trigger==='load')oi.delay=num(o.delay,0,0,10000)+i*num(o.stagger,80,0,2000);
  t.setAttribute('data-cms-anim',m.effect);t.setAttribute('data-cms-anim-opts',JSON.stringify(oi));t.classList.remove('cms-in');void t.offsetWidth;var p=setup(t);if(p)p();}
 if(el.scrollIntoView)el.scrollIntoView({block:'center',behavior:rm?'auto':'smooth'});}
function start(){h.classList.add('cms-m-run');if(rm)h.classList.remove('cms-m');var G=w.gsap,ST=w.ScrollTrigger;if(G&&ST&&G.registerPlugin)G.registerPlugin(ST);var els=[].slice.call(d.querySelectorAll('[data-cms-anim]'));for(var i=0;i<els.length;i++)init(els[i]);if(w.parent&&w.parent!==w)w.addEventListener('message',onMsg);}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start();
})();
`;
