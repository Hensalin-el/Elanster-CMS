import { parseDocument } from "htmlparser2";
import type { AnyNode, Element } from "domhandler";
import type { DraftFile } from "@/db/schema";

/* Page-by-page checks for a multi-page draft. The site-wide checks (sitecheck, finalverify) answer "is the site fine?"; these answer "which page is
   not?", so the AI can be sent back to fix exactly that page before it may finish, and the person can see it on the draft. Everything is plain string
   and tree work on the file list: no network, no browser. Only top-level .html files are pages (css/, js/ and sub-folders are shared files). A page
   that was planned but never written still gets a result, because a missing page is the worst page problem there is.
   Placeholders like [Your phone number] are expected in drafts, so they are only counted, never reported as a problem. */

export type PageIssue = { id: string; severity: "fail" | "warn"; message: string };
export type PageResult = { file: string; title: string; ok: boolean; words: number; placeholders: number; issues: PageIssue[] };

// Limits, in one place so the messages and the rules cannot drift apart.
const TITLE_MIN = 15, TITLE_MAX = 70, DESC_MIN = 50, DESC_MAX = 170;
const WORDS_THIN = 80, WORDS_EMPTY = 25; // visible words in the main area
const SAME_TEXT = 0.85; // word-set Jaccard above which two pages are "the same page"
const MAX_LINK_ISSUES = 6, BRIEF_MAX = 2500;

const isEl = (n: AnyNode): n is Element => n.type === "tag" || n.type === "script" || n.type === "style";
const isHtml = (p: string) => /\.html?$/i.test(p);
const flat = (s: string) => s.replace(/\s+/g, " ").trim();
const NOT_TEXT = new Set(["script", "style", "noscript", "svg", "template", "head", "title"]);
const hidden = (e: Element) => e.attribs.hidden !== undefined || e.attribs["aria-hidden"] === "true";

/** Every element below `n`, in document order. */
function elements(n: { children?: AnyNode[] }, out: Element[] = []): Element[] {
  for (const c of n.children ?? []) if (isEl(c)) { out.push(c); elements(c, out); }
  return out;
}
/** Visible words of a subtree. `skip` names areas that are left out (menus, footers on pages without a <main>). */
function textOf(n: AnyNode, skip: Set<string>): string {
  if (n.type === "text") return (n as unknown as { data: string }).data;
  if (!isEl(n) || NOT_TEXT.has(n.name) || skip.has(n.name) || hidden(n)) return "";
  return n.children.map((c) => textOf(c, skip)).join(n.name === "br" || /^(p|div|li|h[1-6]|section|article|td|th|tr)$/.test(n.name) ? " " : "");
}
const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu;
const wordsIn = (s: string) => s.match(WORD) ?? [];

/** Where a link or picture on a top-level page points: a file path in the site, plus its #fragment. Null for outside addresses (http, mailto, tel, data...). */
function resolve(href: string, have: Set<string>): { path: string; frag: string } | null {
  const h = href.trim();
  if (!h || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(h)) return null;
  const hash = h.indexOf("#");
  let frag = hash >= 0 ? h.slice(hash + 1) : "";
  try { frag = decodeURIComponent(frag); } catch { /* keep it as written */ }
  const bare = (hash >= 0 ? h.slice(0, hash) : h).split("?")[0];
  if (!bare) return { path: "", frag };
  const out: string[] = [];
  for (const s of bare.replace(/^\/+/, "").split("/")) { if (s === "." || s === "") continue; if (s === "..") out.pop(); else out.push(s); }
  let p = out.join("/");
  if (!p || bare.endsWith("/")) p = p ? `${p}/index.html` : "index.html";
  else if (!/\.[a-z0-9]+$/i.test(out[out.length - 1])) p = have.has(`${p}/index.html`) && !have.has(`${p}.html`) ? `${p}/index.html` : `${p}.html`;
  return { path: p, frag };
}

type Parsed = {
  file: string; title: string; description: string; h1s: string[]; levels: number[]; ids: Set<string>; main: string[]; mainWords: number; placeholders: number;
  lang: boolean; viewport: boolean; els: Element[];
};

function parse(file: string, html: string): Parsed {
  const doc = parseDocument(html, { decodeEntities: true });
  const els = elements(doc);
  const tag = (name: string) => els.filter((e) => e.name === name);
  const body = tag("body")[0];
  const root = tag("html")[0];
  const title = flat(tag("title").map((t) => t.children.map((c) => (c.type === "text" ? (c as unknown as { data: string }).data : "")).join("")).join(" "));
  const desc = tag("meta").find((m) => (m.attribs.name ?? "").toLowerCase() === "description");
  const headings = els.filter((e) => /^h[1-6]$/.test(e.name) && !hidden(e));
  const ids = new Set<string>();
  for (const e of els) { if (e.attribs.id) ids.add(e.attribs.id); if (e.name === "a" && e.attribs.name) ids.add(e.attribs.name); }
  // The main area is <main> when the page has one; otherwise the body without its menu, header and footer, so shared chrome never counts as content.
  const mainEl = tag("main")[0];
  const mainText = mainEl ? textOf(mainEl, new Set()) : body ? textOf(body, new Set(["header", "nav", "footer"])) : doc.children.map((c) => textOf(c, new Set(["header", "nav", "footer"]))).join(" ");
  const main = wordsIn(mainText).map((w) => w.toLowerCase());
  const visible = body ? textOf(body, new Set()) : mainText;
  return {
    file, title, description: flat(desc?.attribs.content ?? ""), h1s: headings.filter((h) => h.name === "h1").map((h) => flat(textOf(h, new Set()))),
    levels: headings.map((h) => Number(h.name[1])), ids, main, mainWords: main.length, placeholders: (visible.match(/\[[^\]\n]{1,80}\]/g) ?? []).length,
    lang: !!root?.attribs.lang?.trim(), viewport: tag("meta").some((m) => (m.attribs.name ?? "").toLowerCase() === "viewport"), els,
  };
}

const jaccard = (a: Set<string>, b: Set<string>) => {
  let inter = 0; for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter; return union ? inter / union : 0;
};
const norm = (s: string) => flat(s).toLowerCase();
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const cleanPlanned = (f: string) => f.trim().replace(/^\.?\/+/, "");

/** One result per page: index.html first, then the planned order, then the rest A to Z. Planned pages with no file get a "missing-file" failure. */
export function pageChecks(files: DraftFile[], planned: { file: string; title: string }[] = []): PageResult[] {
  const pagesByPath = new Map<string, DraftFile>();
  for (const f of files) if (!f.b64 && isHtml(f.path) && !f.path.includes("/")) pagesByPath.set(f.path, f);
  const have = new Set(files.map((f) => f.path));
  const plan = planned.map((p) => ({ file: cleanPlanned(p.file), title: p.title })).filter((p) => p.file);
  const plannedTitle = new Map(plan.map((p) => [p.file, p.title]));

  const order: string[] = [];
  const add = (p: string) => { if (!order.includes(p)) order.push(p); };
  if (pagesByPath.has("index.html")) add("index.html");
  for (const p of plan) add(p.file);
  for (const p of [...pagesByPath.keys()].sort()) add(p);

  // A planned page counts as written only when a real, non-empty HTML file exists for it.
  const written = (p: string) => { const f = files.find((x) => x.path === p && !x.b64); return !!f && isHtml(p) && f.content.trim() !== ""; };
  const missing = new Set(order.filter((p) => !written(p)));
  const parsed = new Map<string, Parsed>();
  for (const p of order) if (!missing.has(p)) parsed.set(p, parse(p, files.find((x) => x.path === p)!.content));
  const home = order.find((p) => p === "index.html" && !missing.has(p)) ?? order.find((p) => !missing.has(p));

  const issues = new Map<string, PageIssue[]>(order.map((p) => [p, []]));
  const put = (file: string, id: string, severity: "fail" | "warn", message: string) => issues.get(file)!.push({ id, severity, message });

  for (const file of order) {
    if (missing.has(file)) { put(file, "missing-file", "fail", `${file} was planned but the AI never wrote it`); continue; }
    const pg = parsed.get(file)!;

    // title
    if (!pg.title) put(file, "title", "fail", `${file} has no <title>`);
    else {
      if (pg.title.length < TITLE_MIN || pg.title.length > TITLE_MAX) put(file, "title-length", "warn", `${file} title is ${pg.title.length} characters; aim for ${TITLE_MIN} to ${TITLE_MAX}`);
      // Template leftovers show up in browser tabs and search results, so they fail.
      if (/lorem|untitled|todo|[[\]]/i.test(pg.title) || /^(document|home page|home|page)$/i.test(pg.title)) put(file, "title-template", "fail", `${file} title looks like template text: "${clip(pg.title, 50)}"`);
    }
    // description
    if (!pg.description) put(file, "description", "fail", `${file} has no meta description`);
    else if (pg.description.length < DESC_MIN || pg.description.length > DESC_MAX) put(file, "description-length", "warn", `${file} description is ${pg.description.length} characters; aim for ${DESC_MIN} to ${DESC_MAX}`);
    // headings
    const filled = pg.h1s.filter(Boolean).length;
    if (pg.h1s.length === 0 || filled === 0) put(file, "h1", "fail", `${file} has no main heading (h1)`);
    else if (pg.h1s.length > 1) put(file, "h1", "fail", `${file} has ${pg.h1s.length} h1 headings; it needs exactly one`);
    for (let i = 1; i < pg.levels.length; i++) {
      if (pg.levels[i] > pg.levels[i - 1] + 1) { put(file, "heading-order", "warn", `${file} jumps from h${pg.levels[i - 1]} to h${pg.levels[i]}; do not skip a heading level`); break; }
    }
    // page setup
    if (!pg.lang) put(file, "lang", "warn", `${file} has no language on the <html> tag`);
    if (!pg.viewport) put(file, "viewport", "fail", `${file} has no viewport tag, so phones show it as a tiny desktop page`);
    // content
    if (pg.mainWords < WORDS_EMPTY) put(file, "content-empty", "fail", `${file} is almost empty (${pg.mainWords} words)`);
    else if (pg.mainWords < WORDS_THIN && file !== home) put(file, "content-thin", "warn", `${file} is a thin page (${pg.mainWords} words; aim for ${WORDS_THIN} or more)`);

    // links
    const links = pg.els.filter((e) => e.name === "a" && e.attribs.href !== undefined);
    const broken: string[] = [];
    for (const a of links) {
      const href = a.attribs.href; const t = resolve(href, have); if (!t) continue;
      const label = clip(flat(textOf(a, new Set())) || a.attribs["aria-label"] || "picture link", 40);
      const where = `${file}, link "${label}"`;
      if (t.path === "") {
        if (t.frag && t.frag.toLowerCase() !== "top" && !pg.ids.has(t.frag)) broken.push(`${where}: "${href}" points to a section that is not on this page`);
        continue;
      }
      if (missing.has(t.path) && plannedTitle.has(t.path)) { broken.push(`${where}: "${href}" goes to ${t.path}, which was planned but never written`); continue; }
      if (!have.has(t.path)) { broken.push(`${where}: "${href}" goes to a file that does not exist`); continue; }
      const other = parsed.get(t.path);
      if (t.frag && t.frag.toLowerCase() !== "top" && other && !other.ids.has(t.frag)) broken.push(`${where}: "${href}" points to a section that is not on ${t.path}`);
    }
    for (const m of broken.slice(0, MAX_LINK_ISSUES)) put(file, "link-broken", "fail", `Broken link on ${m}`);
    if (broken.length > MAX_LINK_ISSUES) put(file, "link-broken", "fail", `${file} has ${broken.length - MAX_LINK_ISSUES} more broken links`);

    // pictures
    const imgs = pg.els.filter((e) => e.name === "img" && !hidden(e));
    const noAlt = imgs.filter((i) => i.attribs.alt === undefined); // alt="" is fine: it marks a decorative picture
    if (noAlt.length) put(file, "image-alt", "warn", `${file} has ${noAlt.length} picture${noAlt.length > 1 ? "s" : ""} without alt text`);
    const gone = [...new Set(imgs.map((i) => i.attribs.src).filter((s): s is string => !!s).filter((s) => { const t = resolve(s, have); return !!t && !!t.path && !have.has(t.path); }))];
    if (gone.length) put(file, "image-missing", "fail", `${file} uses ${gone.length} picture file${gone.length > 1 ? "s" : ""} that ${gone.length > 1 ? "do" : "does"} not exist: ${gone.slice(0, 3).map((g) => clip(g, 40)).join(", ")}${gone.length > 3 ? "…" : ""}`);
  }

  // Cross-page rules: the first page to use something owns it, every later page is the one flagged.
  const seen = { title: new Map<string, string>(), desc: new Map<string, string>(), h1: new Map<string, string>() };
  const kept: Parsed[] = [];
  for (const file of order) {
    const pg = parsed.get(file); if (!pg) continue;
    const dup = (m: Map<string, string>, v: string) => { const k = norm(v); if (!k) return undefined; const o = m.get(k); if (!o) m.set(k, file); return o; };
    const t = dup(seen.title, pg.title); if (t) put(file, "title-unique", "fail", `${file} has the same <title> as ${t}`);
    const d = dup(seen.desc, pg.description); if (d) put(file, "description-unique", "fail", `${file} has the same description as ${d}`);
    const h = dup(seen.h1, pg.h1s.find(Boolean) ?? ""); if (h) put(file, "h1-unique", "warn", `${file} has the same main heading as ${h}`);
    // Too-short pages are already "almost empty"; comparing them would only repeat that.
    if (pg.mainWords >= WORDS_EMPTY) {
      const mine = new Set(pg.main);
      const twin = kept.find((o) => jaccard(mine, new Set(o.main)) > SAME_TEXT);
      if (twin) put(file, "content-duplicate", "fail", `${file} repeats ${twin.file}: most of the text is the same`);
      kept.push(pg);
    }
  }

  return order.map((file) => {
    const pg = parsed.get(file);
    const list = issues.get(file)!.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "fail" ? -1 : 1));
    return { file, title: pg?.title || plannedTitle.get(file) || file, ok: !list.some((i) => i.severity === "fail"), words: pg?.mainWords ?? 0, placeholders: pg?.placeholders ?? 0, issues: list };
  });
}

/** The note sent back to the AI when a page fails: pages separated by "; ", each page's problems by " | ". Only failures, at most 2500 characters, "" when all is well. */
export function pageBrief(results: PageResult[]): string {
  const parts = results.filter((r) => !r.ok).map((r) => `${r.file}: ${r.issues.filter((i) => i.severity === "fail").map((i) => i.message).join(" | ")}`);
  if (!parts.length) return "";
  const text = `PAGE CHECK: ${parts.join("; ")}`;
  return text.length > BRIEF_MAX ? `${text.slice(0, BRIEF_MAX - 1)}…` : text;
}

/** Counts for the draft: how many pages, how many pass, and how many warnings there are in all. */
export function pageSummary(results: PageResult[]): { pages: number; ok: number; warnings: number } {
  return { pages: results.length, ok: results.filter((r) => r.ok).length, warnings: results.reduce((n, r) => n + r.issues.filter((i) => i.severity === "warn").length, 0) };
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Which page files a client's "where" text points at. Whole-site words win; otherwise file names and "<name> page" wording; [] when unclear. */
export function requestPages(request: { request: string; where: string }, files: string[]): string[] {
  const where = ` ${request.where.toLowerCase()} `;
  const pages = files.filter((f) => isHtml(f) && !f.includes("/"));
  if (!where.trim()) return [];
  if (/\b(every|all|each)\s+(the\s+)?pages?\b|\bsite[\s-]?wide\b|\bwhole\s+site\b|\bentire\s+site\b|\bmenu\b|\bnavigation\b|\bnavbar\b|\bfooter\b/.test(where)) return pages;
  const hit = new Set<string>();
  const home = pages.includes("index.html") ? "index.html" : pages[0];
  if (home && /\b(home\s*page|homepage|home\s+screen|front\s+page|landing\s+page|hero|header)\b/.test(where)) hit.add(home);
  for (const f of pages) {
    const slug = f.replace(/\.html?$/i, "").toLowerCase();
    if (new RegExp(`(?<![\\w/-])${esc(f.toLowerCase())}`).test(where)) { hit.add(f); continue; }
    if (slug === "index") continue;
    // "services" also matches "service page"; "our-team" matches "our team page"; "about" also matches "about us page".
    const words = esc(slug.replace(/s$/, "")).replace(/[-_]+/g, "[\\s_-]+");
    if (new RegExp(`\\b${words}s?(?:[\\s_-]+(?:us|me))?[\\s_-]+page\\b`).test(where)) hit.add(f);
  }
  return pages.filter((f) => hit.has(f));
}
