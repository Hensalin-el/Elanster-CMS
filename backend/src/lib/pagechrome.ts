import { parseDocument } from "htmlparser2";
import type { AnyNode, Element } from "domhandler";
import type { DraftFile } from "@/db/schema";

/* Keeps the shared parts of a multi-page site the same on every page, without asking the AI. The site is plain files with no includes, so
   every page repeats the header (logo and menu) and footer, and pages written one by one drift: a menu link missing on one page, another
   footer, a page that forgot css/theme.css or js/kit.js. index.html is the reference. chromeCheck reports the differences in plain words;
   syncChrome copies the reference header and footer onto only the pages that differ and adds the shared stylesheets and scripts they forgot.
   Everything is read and edited by source position, so the rest of a page stays byte for byte as it was. */

export type ChromeIssue = { page: string; kind: "header" | "footer" | "menu" | "assets" | "missing"; message: string };
export type ChromeResult = { ok: boolean; issues: ChromeIssue[]; pages: number };
export type ChromeSync = { files: DraftFile[]; changed: string[]; notes: string[] };

const HOME = "index.html";
const isEl = (n: AnyNode): n is Element => n.type === "tag" || n.type === "script" || n.type === "style";
const pos = (n: AnyNode) => n as unknown as { startIndex: number | null; endIndex: number | null };
const flat = (s: string) => s.replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unesc = (s: string) => s.replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&amp;/gi, "&");
const textOf = (n: AnyNode): string => (n.type === "text" ? (n as unknown as { data: string }).data : isEl(n) && !/^(script|style|svg|template|noscript)$/.test(n.name) ? n.children.map(textOf).join(" ") : "");
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const eolOf = (html: string) => (html.includes("\r\n") ? "\r\n" : "\n");
const OPEN = /^<[a-z][^\s/>]*(?:"[^"]*"|'[^']*'|[^'">])*>/i;

/** Every element under `nodes`, in document order. */
function all(nodes: AnyNode[], out: Element[] = []): Element[] {
  for (const n of nodes) if (isEl(n)) { out.push(n); all(n.children, out); }
  return out;
}
function inside(n: Element, names: string[]): boolean {
  for (let p = n.parent as Element | null; p; p = p.parent as Element | null) if (names.includes(p.name)) return true;
  return false;
}
const classOf = (e: Element) => e.attribs.class ?? "";
/** True when this element or any parent below `stop` has a class matching `re` (a language switcher is usually a wrapper list). */
function classAbove(e: Element, re: RegExp, stop: Element): boolean {
  for (let p: Element | null = e; p && p !== stop; p = p.parent as Element | null) if (re.test(classOf(p))) return true;
  return false;
}

/* ---------- attribute editing on an opening tag ---------- */
const valueRe = `(?:"[^"]*"|'[^']*'|[^\\s>]+)`;
function removeAttr(tag: string, name: string): string {
  return tag.replace(new RegExp(`\\s${name}(?:\\s*=\\s*${valueRe})?(?=[\\s/>])`, "i"), "");
}
function setAttr(tag: string, name: string, value: string): string {
  const re = new RegExp(`(\\s${name}\\s*=\\s*)${valueRe}`, "i");
  if (re.test(tag)) return tag.replace(re, (_m, p: string) => `${p}"${esc(value)}"`);
  return removeAttr(tag, name).replace(/\s*\/?>$/, (m) => ` ${name}="${esc(value)}"${m}`);
}

/* ---------- links ---------- */
const EXTERNAL = /^([a-z][a-z0-9+.-]*:|\/\/)/i;
/** One comparable address for a link written on `page`: "./", "/" and "index.html" are the home page, "?query" is dropped, and "#x" on the home page is
    "index.html#x", the same as on any other page. A "#x" on another page stays that page's own anchor. Null for links that go nowhere. */
function linkKey(page: string, href: string): string | null {
  const h = unesc(href).trim();
  if (!h || h === "#" || /^javascript:/i.test(h)) return null;
  if (h.startsWith("#")) return page + h;
  if (EXTERNAL.test(h)) return h.toLowerCase().replace(/\/+$/, "");
  const hash = h.includes("#") ? h.slice(h.indexOf("#")) : "";
  let path = h.split("#")[0].split("?")[0].replace(/^(\.\/)+/, "").replace(/^\/+/, "");
  if (!path || path.endsWith("/")) path += "index.html";
  else if (!/\.[a-z0-9]+$/i.test(path.split("/").pop() ?? "")) path += ".html";
  return path + (hash === "#" ? "" : hash);
}
const isExternalKey = (k: string) => EXTERNAL.test(k);
const pathOf = (k: string) => k.split("#")[0];

type Link = { key: string; label: string };
function labelOf(a: Element, key: string): string {
  const t = flat(textOf(a));
  if (t) return t;
  const img = all(a.children).find((c) => c.name === "img" && c.attribs.alt?.trim());
  return flat(a.attribs["aria-label"] ?? img?.attribs.alt ?? a.attribs.title ?? "") || key;
}
/** Links that differ on purpose from page to page: buttons, a language switcher and "skip to content". They never count as a difference. */
const CTA = /(^|[\s_-])(btn|button|cta)($|[\s_-])/i;
const LANG = /(^|[\s_-])(lang|language|locale|translate)/i;
const SKIP = /(^|[\s_-])skip/i;
const BRAND = /(^|[\s_-])(logo|brand|site-title|wordmark)/i;
const ignored = (a: Element, root: Element) => CTA.test(classOf(a)) || SKIP.test(classOf(a)) || a.attribs.hreflang !== undefined || a.attribs.lang !== undefined || classAbove(a, LANG, root);

/* ---------- reading one page ---------- */
type Region = { el: Element; start: number; end: number };
type Asset = { key: string; css: boolean; tag: string; start: number; end: number };
type Parsed = {
  html: string; els: Element[]; header: Region | null; footer: Region | null;
  brand: Link | null; menu: Link[]; footLinks: Link[]; footText: string; assets: Asset[];
};

const region = (el: Element): Region | null => { const p = pos(el); return p.startIndex != null && p.endIndex != null ? { el, start: p.startIndex, end: p.endIndex + 1 } : null; };

/** The header that holds the logo and menu: the first page-level <header> with a <nav> or links in it (a hero <header> with neither is not it), else a page-level <nav>. */
function findHeader(els: Element[]): Region | null {
  const blocked = ["main", "article", "section", "aside", "footer"];
  const anchors = (e: Element) => all(e.children).filter((c) => c.name === "a" && c.attribs.href !== undefined);
  const h = els.find((e) => e.name === "header" && !inside(e, blocked) && (all(e.children).some((c) => c.name === "nav") || anchors(e).length >= 2));
  if (h) return region(h);
  const nav = els.find((e) => e.name === "nav" && !inside(e, [...blocked, "header"]));
  return nav ? region(nav) : null;
}
/** The last page-level <footer>; a footer inside an article or card is not the site footer. */
function findFooter(els: Element[]): Region | null {
  const f = els.filter((e) => e.name === "footer" && !inside(e, ["article", "section", "aside", "blockquote"])).pop();
  return f ? region(f) : null;
}

function headerParts(page: string, h: Element): { brand: Link | null; menu: Link[] } {
  const anchors = all(h.children).filter((c) => c.name === "a" && c.attribs.href !== undefined);
  const hasNav = h.name === "nav" || all(h.children).some((c) => c.name === "nav");
  let brand: Link | null = null; const menu: Link[] = []; const seen = new Set<string>();
  for (const a of anchors) {
    if (ignored(a, h)) continue;
    const key = linkKey(page, a.attribs.href ?? "");
    const inNav = h.name === "nav" || inside(a, ["nav"]);
    const named = BRAND.test(classOf(a));
    // with no brand class, a home link standing outside the nav is the logo
    const logo = named || (hasNav && !inNav && key !== null && pathOf(key) === HOME && !key.includes("#"));
    if (logo) { brand ??= { key: key ?? "", label: labelOf(a, key ?? "") }; continue; }
    if (key === null || isExternalKey(key) || (hasNav && !inNav) || seen.has(key)) continue;
    seen.add(key); menu.push({ key, label: labelOf(a, key) });
  }
  return { brand, menu };
}
function footerParts(page: string, f: Element): { links: Link[]; text: string } {
  const links: Link[] = []; const seen = new Set<string>();
  for (const a of all(f.children)) {
    if (a.name !== "a" || a.attribs.href === undefined || ignored(a, f)) continue;
    const key = linkKey(page, a.attribs.href); if (key === null || seen.has(key)) continue;
    seen.add(key); links.push({ key, label: labelOf(a, key) });
  }
  return { links, text: flat(textOf(f)) };
}

/** Local files keep their path; Google Fonts counts as one asset whatever families it asks for; other outside files are told apart by address without the query. */
function assetKey(href: string): string | null {
  const h = unesc(href).trim().split("#")[0]; if (!h || /^data:/i.test(h)) return null;
  if (EXTERNAL.test(h)) { const u = h.replace(/^\/\//, "https://").split("?")[0].toLowerCase(); return /^https?:\/\/fonts\.googleapis\.com/.test(u) ? "ext:fonts.googleapis.com" : `ext:${u.replace(/^https?:\/\//, "")}`; }
  return h.split("?")[0].replace(/^(\.\/)+/, "").replace(/^\/+/, "");
}
function assetsOf(html: string, els: Element[]): Asset[] {
  const out: Asset[] = [];
  for (const e of els) {
    const css = e.name === "link" && /(^|\s)stylesheet(\s|$)/i.test(e.attribs.rel ?? "") ? e.attribs.href : undefined;
    const js = e.name === "script" ? e.attribs.src : undefined;
    const raw = css ?? js; if (raw === undefined) continue;
    const key = assetKey(raw), p = pos(e); if (!key || p.startIndex == null || p.endIndex == null) continue;
    out.push({ key, css: css !== undefined, tag: html.slice(p.startIndex, p.endIndex + 1), start: p.startIndex, end: p.endIndex + 1 });
  }
  return out;
}

function parsePage(path: string, html: string): Parsed {
  const els = all(parseDocument(html, { withStartIndices: true, withEndIndices: true }).children);
  const header = findHeader(els), footer = findFooter(els);
  const hp = header ? headerParts(path, header.el) : { brand: null, menu: [] as Link[] };
  const fp = footer ? footerParts(path, footer.el) : { links: [] as Link[], text: "" };
  return { html, els, header, footer, brand: hp.brand, menu: hp.menu, footLinks: fp.links, footText: fp.text, assets: assetsOf(html, els) };
}

/** A real page: a top-level HTML document. Fragments, partials (_name.html) and pictures stored as text are not pages. */
const isPage = (f: DraftFile) => !f.b64 && !f.path.includes("/") && /\.html?$/i.test(f.path) && !/^[_.]/.test(f.path) && /<(?:html|body|head)\b|<!doctype/i.test(f.content);

/* ---------- comparing ---------- */
const TRIO = ["css/kit.css", "css/theme.css", "css/style.css"];
/** Files every page of a kit-built site needs once the home page uses them, even if no other page has them yet (so a two-page site is still checked). */
const ALWAYS = [...TRIO, "js/kit.js"];
const pageSpecific = (key: string) => !key.startsWith("ext:") && (/^(css|js)\/pages\//i.test(key) || /^home-/i.test(key.split("/").pop() ?? ""));
const nice = (key: string) => (key === "ext:fonts.googleapis.com" ? "the Google Fonts stylesheet" : key.replace(/^ext:/, ""));

function diffLinks(page: string, where: string, canon: Link[], mine: Link[], ordered: boolean): string[] {
  const out: string[] = []; const cm = new Map(canon.map((l) => [l.key, l.label])), mm = new Map(mine.map((l) => [l.key, l.label]));
  for (const l of canon) if (!mm.has(l.key)) out.push(`${page} has no '${l.label}' link in its ${where}; ${HOME} has one`);
  for (const l of mine) if (!cm.has(l.key)) out.push(`${page} has a '${l.label}' link in its ${where} that ${HOME} does not have`);
  for (const l of canon) { const m = mm.get(l.key); if (m !== undefined && m !== l.label) out.push(`${page} calls the ${where} link to ${l.key} '${m}'; ${HOME} calls it '${l.label}'`); }
  if (!out.length && ordered && canon.map((l) => l.key).join("\n") !== mine.map((l) => l.key).join("\n")) out.push(`The ${where} links on ${page} are in a different order from ${HOME}`);
  return out;
}

type Analysis = { pages: number; issues: ChromeIssue[]; canon: Parsed | null; parsed: Map<string, Parsed>; missingAssets: Map<string, Asset[]>; badOrder: Set<string> };

function analyse(files: DraftFile[]): Analysis {
  const pages = files.filter(isPage), issues: ChromeIssue[] = [];
  const parsed = new Map<string, Parsed>(), missingAssets = new Map<string, Asset[]>(), badOrder = new Set<string>();
  const cf = pages.find((f) => f.path === HOME);
  if (!cf) return { pages: pages.length, issues, canon: null, parsed, missingAssets, badOrder };
  const canon = parsePage(HOME, cf.content);
  const others = pages.filter((f) => f !== cf);
  for (const f of others) parsed.set(f.path, parsePage(f.path, f.content));

  // assets that the other pages should share with the home page
  const common = canon.assets.filter((a, i) => canon.assets.findIndex((b) => b.key === a.key) === i && !pageSpecific(a.key)
    && (ALWAYS.includes(a.key) || others.some((o) => parsed.get(o.path)?.assets.some((b) => b.key === a.key))));

  for (const f of others) {
    const p = parsed.get(f.path)!; const mine: ChromeIssue[] = [];
    const add = (kind: ChromeIssue["kind"], message: string) => mine.push({ page: f.path, kind, message });

    if (canon.header) {
      if (!p.header) add("header", `${f.path} has no header or menu; ${HOME} has one`);
      else {
        if (canon.brand && (!p.brand || p.brand.label !== canon.brand.label || p.brand.key !== canon.brand.key))
          add("header", p.brand ? `The logo or site name in the header of ${f.path} ('${p.brand.label}') is different from ${HOME} ('${canon.brand.label}')` : `${f.path} has no logo or site name link in its header; ${HOME} has one`);
        for (const m of diffLinks(f.path, "menu", canon.menu, p.menu, true)) add("menu", m);
      }
    }
    if (canon.footer) {
      if (!p.footer) add("footer", `${f.path} has no footer; ${HOME} has one`);
      else {
        const d = diffLinks(f.path, "footer", canon.footLinks, p.footLinks, false);
        for (const m of d) add("footer", m);
        if (!d.length && p.footText !== canon.footText) add("footer", `The footer text on ${f.path} is different from ${HOME}`);
      }
    }

    const have = new Set(p.assets.map((a) => a.key)); const miss: Asset[] = [];
    for (const a of common) if (!have.has(a.key)) { miss.push(a); add("assets", `${f.path} does not load ${nice(a.key)}, which ${HOME} loads`); }
    if (miss.length) missingAssets.set(f.path, miss);
    const trio = p.assets.filter((a) => TRIO.includes(a.key)).filter((a, i, xs) => xs.findIndex((b) => b.key === a.key) === i);
    if (trio.map((a) => a.key).join() !== [...trio].sort((a, b) => TRIO.indexOf(a.key) - TRIO.indexOf(b.key)).map((a) => a.key).join()) {
      badOrder.add(f.path); add("assets", `${f.path} loads its stylesheets in the wrong order; they must be css/kit.css, then css/theme.css, then css/style.css`);
    }
    issues.push(...mine);
  }

  // pages the home menu points to that were planned but never written
  // a one-page site has nothing to be missing from: its menu is anchors, or links the owner has not built yet
  const named = new Set<string>();
  for (const l of others.length ? canon.menu : []) {
    const t = pathOf(l.key);
    if (t !== HOME && /\.html?$/i.test(t) && !files.some((f) => f.path === t) && !named.has(t)) {
      named.add(t); issues.push({ page: t, kind: "missing", message: `The menu on ${HOME} links to ${t}, but there is no such page` });
    }
  }
  return { pages: pages.length, issues, canon, parsed, missingAssets, badOrder };
}

/** Compares every page with index.html. Differences that are on purpose (highlighting the current page, a language switcher, a button only some pages have, class names, icons) are not reported. */
export function chromeCheck(files: DraftFile[]): ChromeResult {
  const a = analyse(files);
  return { ok: a.issues.length === 0, issues: a.issues, pages: a.pages };
}

/** One line for a report or prompt. */
export function chromeSummary(files: DraftFile[]): string {
  const r = chromeCheck(files);
  if (r.pages <= 1 && r.ok) return "Shared menu and footer: only one page, nothing to compare";
  if (r.ok) return `Shared menu and footer: same on ${r.pages} of ${r.pages} pages`;
  const bad = new Set(r.issues.filter((i) => i.kind !== "missing").map((i) => i.page)).size;
  const first = r.issues.slice(0, 3).map((i) => i.message).join("; ");
  return `Shared menu and footer: same on ${Math.max(r.pages - bad, 0)} of ${r.pages} pages. ${first}${r.issues.length > 3 ? ` (and ${r.issues.length - 3} more)` : ""}`;
}

/* ---------- repairing ---------- */
const ACTIVE = /(^|[-_])(active|current)($|[-_])/i;
const tokens = (e: Element) => classOf(e).split(/\s+/).filter(Boolean);
const indentAt = (html: string, at: number) => { const line = html.slice(html.lastIndexOf("\n", at - 1) + 1, at); return /^\s*$/.test(line) ? line : ""; };

/** The reference header or footer, made right for `page`: "#x" links go to the home page, the current-page mark moves to this page's own menu link
    (as aria-current, and with the same class the reference used for its current link, if it used one), and nothing else changes. */
function adapt(html: string, page: string, header: boolean): string {
  const els = all(parseDocument(html, { withStartIndices: true, withEndIndices: true }).children);
  const anchors = els.filter((e) => e.name === "a");
  const orig = new Map<Element, string>(), next = new Map<Element, string>();
  const get = (e: Element) => { if (!next.has(e)) { const p = pos(e); const t = p.startIndex == null ? "" : OPEN.exec(html.slice(p.startIndex))?.[0] ?? ""; orig.set(e, t); next.set(e, t); } return next.get(e) ?? ""; };
  const put = (e: Element, fn: (t: string) => string) => { const t = get(e); if (t) next.set(e, fn(t)); };
  const li = (a: Element) => { const p = a.parent as Element | null; return p && p.name === "li" ? p : null; };

  const onA = new Set<string>(), onLi = new Set<string>();
  if (header) for (const a of anchors) { tokens(a).filter((t) => ACTIVE.test(t)).forEach((t) => onA.add(t)); const l = li(a); if (l) tokens(l).filter((t) => ACTIVE.test(t)).forEach((t) => onLi.add(t)); }

  const setClass = (e: Element, keep: string[]) => { if (keep.join(" ") !== tokens(e).join(" ")) put(e, (t) => (keep.length ? setAttr(t, "class", keep.join(" ")) : removeAttr(t, "class"))); };
  for (const a of anchors) {
    const href = a.attribs.href ?? "";
    if (href.length > 1 && href.startsWith("#") && !SKIP.test(classOf(a))) put(a, (t) => setAttr(t, "href", `index.html${href}`));
    if (a.attribs["aria-current"] !== undefined) put(a, (t) => removeAttr(t, "aria-current"));
    if (!header) continue;
    const own = linkKey(HOME, href) === page;
    const keep = tokens(a).filter((t) => !ACTIVE.test(t));
    if (own) { onA.forEach((t) => { if (!keep.includes(t)) keep.push(t); }); put(a, (t) => setAttr(t, "aria-current", "page")); }
    setClass(a, keep);
    const l = li(a);
    if (l && (own || tokens(l).some((t) => ACTIVE.test(t)))) { const k = tokens(l).filter((t) => !ACTIVE.test(t)); if (own) onLi.forEach((t) => { if (!k.includes(t)) k.push(t); }); setClass(l, k); }
  }
  let out = html;
  const edits = [...next.entries()].filter(([e, t]) => orig.get(e) !== t).map(([e, t]) => ({ s: pos(e).startIndex ?? 0, len: (orig.get(e) ?? "").length, t }));
  for (const e of edits.sort((x, y) => y.s - x.s)) out = out.slice(0, e.s) + e.t + out.slice(e.s + e.len);
  return out;
}

/** Puts the reference header or footer on a page: over the one it has, or (when it has none) after <body> for a header and before the closing scripts for a footer. */
function placeRegion(html: string, kind: "header" | "footer", text: string): { html: string; added: boolean } | null {
  const p = parsePage("x", html); const eol = eolOf(html); const t = text.replace(/\r?\n/g, eol);
  const cur = kind === "header" ? p.header : p.footer;
  if (cur) return { html: html.slice(0, cur.start) + t + html.slice(cur.end), added: false };
  const body = p.els.find((e) => e.name === "body"); const bp = body && pos(body).startIndex;
  if (!body || bp == null) return null;
  if (kind === "header") { const at = bp + (OPEN.exec(html.slice(bp))?.[0].length ?? 0); return { html: html.slice(0, at) + eol + t + html.slice(at), added: true }; }
  const ch = body.children; let i = ch.length;
  while (i > 0) { const c = ch[i - 1]; if ((c.type === "text" && !(c as unknown as { data: string }).data.trim()) || c.type === "comment" || (isEl(c) && (c.name === "script" || c.name === "noscript"))) i--; else break; }
  while (i < ch.length && ch[i].type === "text" && !(ch[i] as unknown as { data: string }).data.trim()) i++;
  const first = ch[i]; const fp = first ? pos(first).startIndex : null;
  const at = fp ?? html.toLowerCase().lastIndexOf("</body");
  if (at < 0) return { html: html + eol + t, added: true };
  return { html: html.slice(0, at) + t + eol + indentAt(html, at) + html.slice(at), added: true };
}

/** Adds the shared stylesheets and scripts a page forgot and puts kit, theme, style back in order. Returns the new html. */
function repairAssets(html: string, missing: Asset[], reorder: boolean): string {
  let out = html; const eol = eolOf(html);
  if (reorder) {
    const trio = parsePage("x", out).assets.filter((a) => TRIO.includes(a.key)).filter((a, i, xs) => xs.findIndex((b) => b.key === a.key) === i);
    const sorted = [...trio].sort((a, b) => TRIO.indexOf(a.key) - TRIO.indexOf(b.key));
    const swaps = trio.map((a, i) => ({ s: a.start, e: a.end, t: sorted[i].tag }));
    for (const w of swaps.sort((a, b) => b.s - a.s)) out = out.slice(0, w.s) + w.t + out.slice(w.e);
  }
  for (const a of missing.filter((m) => m.css)) {
    const p = parsePage("x", out); const sheets = p.assets.filter((s) => s.css); const rank = TRIO.indexOf(a.key);
    const later = rank >= 0 ? sheets.filter((s) => TRIO.indexOf(s.key) > rank).sort((x, y) => x.start - y.start)[0] : undefined;
    const earlier = rank >= 0 ? sheets.filter((s) => TRIO.includes(s.key) && TRIO.indexOf(s.key) < rank).sort((x, y) => y.start - x.start)[0] : undefined;
    const before = later ?? (earlier ? undefined : sheets[sheets.length - 1]);
    if (before) out = out.slice(0, before.start) + a.tag + eol + indentAt(out, before.start) + out.slice(before.start);
    else if (earlier) out = out.slice(0, earlier.end) + eol + indentAt(out, earlier.start) + a.tag + out.slice(earlier.end);
    else { const at = out.search(/<\/head\s*>/i); if (at >= 0) out = out.slice(0, at) + "  " + a.tag + eol + out.slice(at); else out = a.tag + eol + out; }
  }
  const js = missing.filter((m) => !m.css);
  if (js.length) {
    const at = out.toLowerCase().lastIndexOf("</body");
    if (at < 0) out += eol + js.map((s) => s.tag).join(eol);
    else { const ind = indentAt(out, at); const start = ind ? at - ind.length : at; out = out.slice(0, start) + js.map((s) => `${ind}  ${s.tag}${eol}`).join("") + out.slice(start); }
  }
  return out;
}

/** Repairs only the pages chromeCheck flags: copies the reference header and footer onto them and adds the shared stylesheets and scripts they forgot.
    A page that is already right is returned as the very same file. Running it again on its own output changes nothing. */
export function syncChrome(files: DraftFile[]): ChromeSync {
  const a = analyse(files); const notes: string[] = []; const changed: string[] = [];
  for (const m of a.issues.filter((i) => i.kind === "missing")) notes.push(`${m.page} is in the menu of ${HOME} but there is no such page, so the link cannot be fixed by copying; add the page or remove the link.`);
  const canon = a.canon; if (!canon) return { files, changed, notes };
  if (a.pages > 1 && !canon.header) notes.push(`${HOME} has no header or menu, so the menus on the other pages were left as they are.`);
  if (a.pages > 1 && !canon.footer) notes.push(`${HOME} has no footer, so the footers on the other pages were left as they are.`);

  const kinds = new Map<string, Set<string>>();
  for (const i of a.issues) if (i.kind !== "missing") { const s = kinds.get(i.page) ?? new Set<string>(); s.add(i.kind); kinds.set(i.page, s); }
  const canonText = (r: Region | null) => (r ? canon.html.slice(r.start, r.end) : "");

  const out = files.map((f) => {
    const k = kinds.get(f.path); if (!k) return f;
    let html = f.content; const same: string[] = [], added: string[] = [];
    const doRegion = (kind: "header" | "footer", label: string) => {
      const r = kind === "header" ? canon.header : canon.footer; if (!r) return;
      const res = placeRegion(html, kind, adapt(canonText(r), f.path, kind === "header")); if (!res) return;
      html = res.html; (res.added ? added : same).push(label);
    };
    if (k.has("header") || k.has("menu")) doRegion("header", k.has("menu") && k.has("header") ? "header and menu" : k.has("menu") ? "menu" : "header");
    if (k.has("footer")) doRegion("footer", "footer");
    const miss = a.missingAssets.get(f.path) ?? [], reorder = a.badOrder.has(f.path);
    if (miss.length || reorder) html = repairAssets(html, miss, reorder);
    if (same.length) notes.push(`${f.path}: ${list(same)} ${same.length > 1 || /and/.test(same[0]) ? "were" : "was"} different from ${HOME} and ${same.length > 1 || /and/.test(same[0]) ? "were" : "was"} copied from it`);
    for (const x of added) notes.push(`${f.path}: had no ${x}, so the one from ${HOME} was added`);
    if (miss.length) notes.push(`${f.path}: ${list(miss.map((m) => nice(m.key)))} ${miss.length > 1 ? "were" : "was"} not loaded and ${miss.length > 1 ? "were" : "was"} added`);
    if (reorder) notes.push(`${f.path}: stylesheets were put back in the order kit, theme, style`);
    if (html === f.content) return f;
    changed.push(f.path); return { ...f, content: html };
  });
  return { files: out, changed, notes };
}
