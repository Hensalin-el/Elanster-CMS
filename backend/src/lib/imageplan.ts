import type { DraftFile } from "@/db/schema";
import { cleanSvg } from "./draftassets";
import { SERVICE_KIND_RE } from "./productindex";
import { ART_SIZES, illustration, paletteFrom, type IllustrationKind } from "./illustrations";

/* Pictures for a generated site, decided by what the site is.
   - Software / SaaS / app / platform: NO photos. Product screens are built in code, and stock photos of laptops or smiling strangers make a product look generic.
   - Everything else (a service business, a shop, a church): every picture place on the demo must show something good-looking, and every picture that is not the
     client's own is marked data-cms-placeholder="true" so the client can see which ones to replace with their own photo (the picture editor lists them).
   The prompt block (imageRules) tells the AI what to do; fillPictureGaps repairs whatever the AI still left broken, with no network, so the demo never shows a
   broken or blank picture. A drawn placeholder is always acceptable; a stranger's face as the client's "team" or "customers" never is. */

export type PictureNeed = "none" | "things" | "service";

const SOFTWARE_RE = /software|saas|\bapp\b|\bapps\b|platform|\bapi\b|dashboard|\bcrm\b|automation|developer tool|web ?app|mobile app|\bai\b|analytics|\bsdk\b/i;
const THINGS_RE = /\b(shop|store|boutique|retail|e-?commerce|market(place)?|kitchenware|cookware|florist|bookshop|gallery|hardware|supplies|showroom|outlet)\b/i;

/** What kind of pictures a site needs. "none" for software (screens are built in code). "things" for a shop or store: photos of products, places and objects suit it
    best, so the prompt asks for those and never for people. "service" for every other business (cleaning, clinic, salon, restaurant, builders, church...): the same
    things-and-places rule applies, but the site also needs pictures for its team, customer and building spots, which must be placeholders rather than strangers.
    A kind that is not recognised is treated as a service: a finished-looking demo is the safer default. `features` only tips an unnamed kind towards software. */
export function pictureNeed(kind: string, features: string[] = []): PictureNeed {
  const k = kind ?? "";
  const service = SERVICE_KIND_RE.test(k) && !/software|saas|app\b|platform/i.test(k);
  if (!service && SOFTWARE_RE.test(k)) return "none";
  if (!service && !k.trim() && features.some((f) => /dashboard|log ?in|sign ?up|api\b|integration|workflow|report(s|ing)?\b|automat/i.test(f))) return "none";
  if (!service && THINGS_RE.test(k)) return "things";
  return "service";
}

/** One planned picture place on the home page. `source` says where the picture comes from: the client's own photo, a stock photo of a thing or place, or drawn art. */
export type PictureSlot = { section: string; heading: string; subject: string; source: "own" | "stock" | "art"; kind: IllustrationKind; width: number; height: number };

/** A picture plan for the home page. The hero ALWAYS gets drawn art (software and services alike), then every second section gets a visual so the page is never just text and boxes.
    Software ("none") uses art everywhere. Other sites alternate stock and art so the same source never appears twice in a row, and the client's own photo comes first when there is one.
    The first section is treated as the hero. */
export function picturePlan(sections: { id: string; heading?: string }[], o: { need: "none" | "things" | "service"; kind: string; hasOwnPhotos: boolean }): PictureSlot[] {
  const kindName = (o.kind ?? "").trim();
  const slot = (section: string, heading: string, subject: string, source: PictureSlot["source"], kind: IllustrationKind): PictureSlot => ({ section, heading, subject, source, kind, ...ART_SIZES[kind] });
  const first = sections[0];
  const plan: PictureSlot[] = [slot(first?.id ?? "hero", first?.heading ?? "", `${kindName} ${first?.heading ?? ""}`.trim() || "website", "art", "hero")];
  // After the hero (art) the next picture should be a different source, so a photo site goes own/stock, art, stock, art, ...
  const later: PictureSlot["source"][] = o.need === "none" ? [] : [...(o.hasOwnPhotos ? (["own"] as const) : []), ...Array.from({ length: Math.max(sections.length, 2) }, (_, i) => (i % 2 === (o.hasOwnPhotos ? 1 : 0) ? "stock" : "art") as PictureSlot["source"])];
  const kinds: IllustrationKind[] = ["feature", "banner", "card"];
  let v = 0;
  for (let i = 1; i < sections.length; i += 2) {
    const s = sections[i], heading = (s.heading ?? "").trim(), source = o.need === "none" ? "art" : later[v] ?? "art";
    const subject = source === "stock" || source === "own" ? subjectQueries(heading, kindName)[0] ?? "interior" : `${heading || kindName}`.trim() || "website";
    plan.push(slot(s.id, heading, subject, source, kinds[v % kinds.length]));
    v++;
  }
  return plan;
}

/** The picture rules for the builder's prompt. */
export function imageRules(need: string): string {
  const art = [
    "ART: add_illustration { subjects: [{ section, subject, kind? }] } draws pictures in the site's colours and returns image paths.",
    "Every page gets large art: the hero art is big and the focal point, and one section uses art full-bleed or oversized. Use <img src=\"images/art-....svg\" alt=\"what it shows\">, never decorative clip-art.",
  ].join("\n");
  if (need === "none") return [
    "PICTURES: this is a software product, so use NO photographs at all (no stock photos, no people, no laptops on desks). Show the product with screens you build in code",
    "(HTML/CSS/SVG mock screens, charts, cards, icons). Do not call find_photos. Every <img> you do add (a logo, an icon) needs real alt text, width and height.",
    art,
  ].join("\n");
  return [
    "PICTURES: this site must look finished on the demo, so EVERY picture place gets a real image file. Work through each place in this order:",
    "1. The client's own photo, if they gave one for it (images/photo-*). Use it as it is.",
    "2. Otherwise call find_photos for THINGS and PLACES only, with a subject taken from that section's heading, in plain words: for example \"clean kitchen\", \"cooking pot\", \"empty treatment room\", \"tools on a workbench\". Pick a result that matches the subject.",
    "3. If nothing fits, use a designed placeholder: a simple tinted SVG saved as images/placeholder-1.svg, -2, ... that says \"Your photo here\" with the subject.",
    "",
    "MARK THE TEMPORARY ONES: every <img> that is not the client's own photo gets data-cms-placeholder=\"true\" (stock photos and designed placeholders alike), so the client can see",
    "which pictures to swap for their own after the draft. Never put that mark on the client's own photos or on the logo.",
    "",
    "NEVER: invent or imply a picture of the client's team, customers, staff, premises or building from a stock photo or a stranger's face; show anyone in pain, distress or illness;",
    "or use a search for \"people\", \"team\", \"family\" or \"customers\". For a service that is about people (a clinic, a salon, a care home, a church), show places, tools and things instead.",
    "A spot that would normally show the team or the building gets a designed placeholder (step 3), marked as above.",
    "",
    "EVERY <img>: alt text that describes the subject plainly (\"A clean, bright kitchen\", not \"image1\"), width and height attributes, and loading=\"lazy\" when it is below the first screen",
    "(the first big picture loads eagerly). Never leave an <img> with an empty or missing src, and never point at a file you did not create.",
    need === "things" ? "This is a shop or store: lead with products, shelves, tools and the place itself." : "",
    art,
  ].filter((l, i, a) => l || (i > 0 && a[i - 1])).join("\n");
}

const PEOPLE_WORDS = /^(team|teams|staff|people|person|persons|family|families|children|child|kids?|customers?|clients?|patients?|members?|men|women|man|woman|girls?|boys?|parents?|mums?|moms?|dads?|friends?|faces?|smiling|happy|testimonials?|reviews?|meet|stories|story|doctors?|nurses?|therapists?|dentists?|barbers?|stylists?|cleaners?|chefs?|plumbers?|builders?|electricians?|pastors?|priests?|founders?|owners?|crew|workers?|employees?|volunteers?|congregation|community|guests?|visitors?|students?|pupils?|teachers?|trainers?|coaches?|couples?|brides?|grooms?|babies|baby|elderly|seniors?|residents?)$/i;
const STOP_WORDS = /^(a|an|the|and|or|of|for|to|in|on|at|with|by|from|our|your|my|we|us|you|i|is|are|what|why|how|who|where|when|about|home|welcome|contact|get|call|book|now|today|more|learn|read|see|view|all|why|choose|works?|work|process|steps?|pricing|prices?|faq|faqs|questions?|services?|offer|offers|section|page|business|company|website|site|local|best|top|quality|trusted|professional|expert|experts|first|new)$/i;
const words = (s: string) => (s.toLowerCase().replace(/&amp;/g, " ").replace(/[^a-z0-9\s'-]/g, " ").split(/\s+/).map((w) => w.replace(/^['-]+|['-]+$/g, "")).filter(Boolean));

/** Up to 3 photo search phrases for a section: things and places only, deterministic. People words (team, customers, family, patients...) are stripped, so a "Meet the team"
    heading never searches for faces. The kind of business gives the fallback subject when the heading has nothing left. */
export function subjectQueries(heading: string, kind: string): string[] {
  const keep = (s: string) => words(s).filter((w) => !PEOPLE_WORDS.test(w) && !STOP_WORDS.test(w) && w.length > 2);
  const h = keep(heading).slice(0, 3);
  const kw = keep(kind).slice(0, 2); const k = kw.join(" ") || "interior";
  const out = h.length
    ? [h.join(" "), `${kw[0] ?? "room"} ${h[0]}`, `${k} interior`]
    : [`${k} interior`, `${k} tools`, `${k} equipment`];
  return [...new Set(out.map((q) => q.trim()).filter(Boolean))].slice(0, 3);
}

/* ---------- the designed placeholder ---------- */

const hex = (c?: string) => { const m = (c ?? "").trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i); if (!m) return "#2563eb"; const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join("") : m[1]; return `#${h.toLowerCase()}`; };
/** Mix a colour with another (t = share of `to`). */
const mix = (c: string, to: [number, number, number], t: number) => { const n = parseInt(c.slice(1), 16); const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * (1 - t) + to[i] * t)); return `#${ch.map((v) => v.toString(16).padStart(2, "0")).join("")}`; };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Simple line drawings on a 120x120 grid, picked from the label's words. */
const DRAWINGS: { re: RegExp; d: string }[] = [
  { re: /kitchen|cook|food|meal|dish|pot\b|restaurant|caf[eé]|bak(e|ery)|menu|chef|dining/i, d: "M20 58h80v26a20 20 0 0 1-20 20H40a20 20 0 0 1-20-20zM14 58h92M52 46h16M44 36q-6-8 0-16M60 36q-6-8 0-16M76 36q-6-8 0-16" },
  { re: /clean|sparkle|wash|laundry|tidy|polish|fresh|hygien/i, d: "M54 16l7 25 25 7-25 7-7 25-7-25-25-7 25-7zM92 76l3 10 10 3-10 3-3 10-3-10-10-3 10-3z" },
  { re: /tool|repair|plumb|electric|build(er|ing work)?\b|fix|workshop|carpent|garage|trade|equipment/i, d: "M84 20a22 22 0 0 0-24 30L24 86a9 9 0 0 0 13 13l36-36a22 22 0 0 0 30-24l-13 13-12-3-3-12z" },
  { re: /building|room|house|home|office|church|chapel|clinic|studio|salon|shop|store|venue|hotel|exterior|interior|premises|space/i, d: "M24 102V34h44v68M68 54h30v48M14 102h92M36 48h8M36 64h8M36 80h8M52 48h8M52 64h8M52 80h8" },
];
const DEFAULT_DRAWING = "M18 28h84a6 6 0 0 1 6 6v56a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6V34a6 6 0 0 1 6-6zM12 86l28-30 22 24 16-16 30 26M86 48m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0";

/** A tasteful stand-in for a photo: a soft tint of the brand colour, a simple line drawing chosen from the label, and the words "Your photo here" with the label.
    Pure and deterministic (the same input is the same text), and safe by construction: no scripts, no outside links, checked with the same rules as an uploaded SVG. */
export function placeholderSvg(o: { label: string; width: number; height: number; color?: string }): string {
  const w = Math.round(Math.min(Math.max(o.width || 1200, 120), 2400)), h = Math.round(Math.min(Math.max(o.height || 800, 80), 2400));
  const base = hex(o.color);
  const bg = mix(base, [255, 255, 255], 0.88), bg2 = mix(base, [255, 255, 255], 0.8), line = mix(base, [0, 0, 0], 0.4), soft = mix(base, [255, 255, 255], 0.6);
  const label = o.label.replace(/\s+/g, " ").trim().slice(0, 60);
  const s = Math.min(w, h) / 300; const cx = w / 2, cy = h * 0.42;
  const draw = DRAWINGS.find((x) => x.re.test(label))?.d ?? DEFAULT_DRAWING;
  const big = Math.round(Math.min(Math.max(Math.min(w, h) * 0.07, 14), 44)), small = Math.round(Math.max(big * 0.62, 11));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label ? `Your photo here: ${label}` : "Your photo here")}">`
    + `<rect width="${w}" height="${h}" fill="${bg}"/>`
    + `<circle cx="${Math.round(w * 0.88)}" cy="${Math.round(h * 0.12)}" r="${Math.round(Math.min(w, h) * 0.34)}" fill="${bg2}"/>`
    + `<circle cx="${Math.round(w * 0.06)}" cy="${Math.round(h * 0.96)}" r="${Math.round(Math.min(w, h) * 0.26)}" fill="${bg2}"/>`
    + `<g transform="translate(${(cx - 60 * s * 1.4).toFixed(1)} ${(cy - 60 * s * 1.4).toFixed(1)}) scale(${(s * 1.4).toFixed(3)})" fill="none" stroke="${line}" stroke-width="${(3 / 1.4).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"><circle cx="60" cy="60" r="58" stroke="${soft}"/><path d="${draw}"/></g>`
    + `<text x="${cx}" y="${Math.round(h * 0.78)}" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="${big}" font-weight="600" fill="${line}">Your photo here</text>`
    + (label ? `<text x="${cx}" y="${Math.round(h * 0.78 + small * 1.7)}" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="${small}" fill="${line}" fill-opacity="0.75">${esc(label)}</text>` : "")
    + `</svg>`;
  const c = cleanSvg(svg);
  return c.ok ? c.svg : `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/></svg>`;
}

/* ---------- reading and repairing pages ---------- */

const MARK = "data-cms-placeholder";
const isHtml = (f: DraftFile) => !f.b64 && /\.html?$/i.test(f.path);
const attr = (tag: string, a: string) => tag.match(new RegExp(`\\s${a}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"))?.slice(1).find((x) => x !== undefined);
const isExternal = (u: string) => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(u);
const dirOf = (p: string) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/") + 1) : "");
const resolvePath = (base: string, rel: string) => { const out: string[] = []; for (const s of (base + rel.split(/[?#]/)[0]).split("/")) { if (s === "." || s === "") continue; if (s === "..") out.pop(); else out.push(s); } return out.join("/"); };
const relFrom = (fromDir: string, target: string) => { const a = fromDir.split("/").filter(Boolean), b = target.split("/"); let i = 0; while (i < a.length && i < b.length - 1 && a[i] === b[i]) i++; return "../".repeat(a.length - i) + b.slice(i).join("/"); };
const target = (page: string, src: string) => resolvePath(src.startsWith("/") ? "" : dirOf(page), src.replace(/^\//, ""));
/** The client's own pictures: never replaced, never marked. */
const isOwn = (p: string) => /(^|\/)images\/(photo-[^/]*|logo(\.[^/]*)?)$/i.test(p);
const isTemp = (src: string) => /(^|\/)stock-[^/]*$/i.test(src) || /(^|\/)images\/placeholder-[^/]*\.svg$/i.test(src.split(/[?#]/)[0]);
const markTag = (tag: string) => (new RegExp(`\\s${MARK}\\s*=\\s*["']true["']`, "i").test(tag) ? tag : tag.replace(/\s*\/?>$/, (e) => ` ${MARK}="true"${e}`));
const setAttr = (tag: string, a: string, v: string) => (attr(tag, a) === undefined ? tag.replace(/\s*\/?>$/, (e) => ` ${a}="${esc(v)}"${e}`) : tag.replace(new RegExp(`(\\s${a}\\s*=\\s*)(?:"[^"]*"|'[^']*')`, "i"), `$1"${esc(v)}"`));

/** Pictures still on the pages that are temporary: marked data-cms-placeholder="true", stock-* photos, or images/placeholder-*.svg. The client's own photos and logo are never listed. */
export function findPlaceholders(files: DraftFile[]): { page: string; src: string; alt: string }[] {
  const out: { page: string; src: string; alt: string }[] = [];
  for (const f of files) {
    if (!isHtml(f)) continue;
    for (const m of f.content.matchAll(/<img\b[^>]*>/gi)) {
      const src = (attr(m[0], "src") ?? "").trim(); if (!src || src.startsWith("data:")) continue;
      if (isOwn(target(f.path, src))) continue;
      const marked = new RegExp(`\\s${MARK}\\s*=\\s*["']true["']`, "i").test(m[0]);
      if (marked || isTemp(src)) out.push({ page: f.path, src, alt: (attr(m[0], "alt") ?? "").trim() });
    }
  }
  return out;
}

/** Marks every <img> in the draft that shows the given picture file as temporary (used after a stock photo or drawn scene is put in a place). */
export function markPlaceholderImg(files: DraftFile[], path: string): DraftFile[] {
  return files.map((f) => {
    if (!isHtml(f) || !f.content.includes("<img")) return f;
    const next = f.content.replace(/<img\b[^>]*>/gi, (tag) => { const src = attr(tag, "src"); return src && !isExternal(src) && target(f.path, src) === path ? markTag(tag) : tag; });
    return next === f.content ? f : { ...f, content: next };
  });
}

const sized = (n: number, d: number) => (n > 0 ? Math.min(Math.max(Math.round(n), 120), 2400) : d);
/** The nearest heading above a position in a page, as plain text: the subject of the picture when it has no alt text. */
const headingBefore = (html: string, at: number) => { let last = ""; for (const m of html.slice(0, at).matchAll(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/gi)) last = m[1].replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); return last; };

/** Gives every <img data-cms-art="true"> that has no src (or whose file is missing or empty) a drawn illustration at images/art-<n>.svg. Art is not a stand-in, so it is not marked as a placeholder. */
function fillArtSlots(files: DraftFile[], color?: string): { files: DraftFile[]; filled: number; notes: string[] } {
  const have = new Map(files.map((f) => [f.path, f])); const taken = new Set(files.map((f) => f.path)); const added: DraftFile[] = []; const notes: string[] = [];
  let seq = 0, filled = 0; const palette = paletteFrom(hex(color));
  const nextPath = () => { let p: string; do p = `images/art-${++seq}.svg`; while (taken.has(p)); taken.add(p); return p; };
  const out = files.map((f) => {
    if (!isHtml(f) || !/data-cms-art/i.test(f.content)) return f;
    const content = f.content.replace(/<img\b[^>]*>/gi, (tag, at: number, whole: string) => {
      if (!/\sdata-cms-art\s*=\s*["']true["']/i.test(tag)) return tag;
      const src = (attr(tag, "src") ?? "").trim();
      if (src && (isExternal(src) || src.startsWith("data:"))) return tag;
      const existing = src ? have.get(target(f.path, src)) : undefined;
      if (existing && (existing.b64 ? existing.content.length > 0 : existing.content.trim().length > 0)) return tag;
      const w = sized(Number(attr(tag, "width")), 1200), h = sized(Number(attr(tag, "height")), 800);
      const subject = (attr(tag, "alt") ?? "").trim() || headingBefore(whole, at) || "website";
      const kind: IllustrationKind = w / h > 2.2 ? "banner" : w >= 1400 ? "hero" : w <= 500 ? "spot" : w <= 900 ? "card" : "feature";
      const p = nextPath();
      added.push({ path: p, content: illustration({ kind, subject, palette, width: w, height: h, seed: `${f.path}|${seq}` }) });
      notes.push(`${f.path}: an empty art slot was filled with a drawn illustration.`);
      filled++;
      let t = setAttr(tag, "src", relFrom(dirOf(f.path), p));
      if (!(attr(t, "alt") ?? "").trim()) t = setAttr(t, "alt", subject);
      if (attr(t, "width") === undefined) t = setAttr(t, "width", String(w));
      if (attr(t, "height") === undefined) t = setAttr(t, "height", String(h));
      return t;
    });
    return content === f.content ? f : { ...f, content };
  });
  return { files: [...out, ...added], filled, notes };
}

/** End-of-build repair with no network. Every <img> whose file does not exist or is empty, and every <img> with no src at all, gets a drawn placeholder file
    (images/placeholder-<n>.svg, sized from the picture's width and height, default 1200x800) and data-cms-placeholder="true". The client's own photos and logo are never touched.
    Running it again changes nothing. For need "none" (software) it does nothing. */
export function fillPictureGaps(files: DraftFile[], o: { need: string; color?: string; art?: boolean }): { files: DraftFile[]; filled: number; notes: string[] } {
  // With `art` on, a picture the builder marked data-cms-art="true" and left empty gets a drawn illustration first (software sites get art, never a "Your photo here" box).
  let artFilled = 0; const artNotes: string[] = [];
  if (o.art) { const a = fillArtSlots(files, o.color); files = a.files; artFilled = a.filled; artNotes.push(...a.notes); }
  if (o.need === "none") return { files, filled: artFilled, notes: artNotes };
  const byPath = new Map(files.map((f) => [f.path, f])); const added: DraftFile[] = []; const made = new Map<string, string>();   // missing file path -> its placeholder file
  const taken = new Set(files.map((f) => f.path)); let n = 0;
  const nextPath = () => { let p: string; do p = `images/placeholder-${++n}.svg`; while (taken.has(p)); taken.add(p); return p; };
  const notes: string[] = [...artNotes]; let filled = artFilled;
  const out = files.map((f) => {
    if (!isHtml(f)) return f;
    const content = f.content.replace(/<img\b[^>]*>/gi, (tag, at: number, whole: string) => {
      const src = (attr(tag, "src") ?? "").trim();
      if (src && (isExternal(src) || src.startsWith("data:"))) return tag;   // somebody else's address: not ours to repair offline
      const path = src ? target(f.path, src) : "";
      if (path && isOwn(path)) return tag;
      const have = path ? byPath.get(path) : undefined;
      if (have && (have.b64 ? have.content.length > 0 : have.content.trim().length > 0)) return /^images\/placeholder-[^/]*\.svg$/i.test(path) ? markTag(tag) : tag;
      const w = sized(Number(attr(tag, "width")), 1200), h = sized(Number(attr(tag, "height")), 800);
      const label = (attr(tag, "alt") ?? "").trim() || headingBefore(whole, at) || "Picture";
      let ph = path ? made.get(path) : undefined;
      if (!ph) {
        ph = nextPath(); if (path) made.set(path, ph);
        added.push({ path: ph, content: placeholderSvg({ label, width: w, height: h, color: o.color }) });
        notes.push(src ? `${f.path}: the picture ${src} was missing, so a "Your photo here" placeholder was put in its place.` : `${f.path}: a picture had no image, so a "Your photo here" placeholder was put in.`);
      }
      filled++;
      let t = setAttr(tag, "src", relFrom(dirOf(f.path), ph)); t = markTag(t);
      if (!(attr(t, "alt") ?? "").trim()) t = setAttr(t, "alt", label);
      if (attr(t, "width") === undefined) t = setAttr(t, "width", String(w));
      if (attr(t, "height") === undefined) t = setAttr(t, "height", String(h));
      return t;
    });
    return content === f.content ? f : { ...f, content };
  });
  return { files: [...out, ...added], filled, notes };
}
