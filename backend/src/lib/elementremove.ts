import { parseDocument } from "htmlparser2";
import type { AnyNode, Element } from "domhandler";
import type { DraftFile } from "@/db/schema";

/* Removing or copying ONE element of a draft page: a button, a picture, a card, an FAQ entry, a menu item, a social link, a line of text.
   The element is found the same way as everywhere else in the editor (the index of each ancestor among its element siblings from <body>
   down, plus the tag names, all checked), so a stale click can never remove a different element. Pictures and other files are never
   deleted here: only the markup goes, so a picture used on another page stays where it is. */

type Pos = { startIndex: number | null; endIndex: number | null };
const isEl = (n: AnyNode): n is Element => n.type === "tag" || n.type === "script" || n.type === "style";
const pos = (n: AnyNode) => n as unknown as Pos;
type Res = { ok: true; files: DraftFile[] } | { ok: false; error: string };
const KEEP = new Set(["body", "html", "head"]);

/** The element at a path with its exact range in the HTML, or null when the path no longer matches this page. */
export function elementRange(html: string, path: number[], tags: string[]): { start: number; end: number; el: Element; parent: Element | null } | null {
  if (!path.length || path.length !== tags.length || path.length > 40 || path.some((n) => !Number.isInteger(n) || n < 0)) return null;
  const doc = parseDocument(html, { withStartIndices: true, withEndIndices: true });
  const body = (function find(ns: AnyNode[]): Element | null { for (const n of ns) { if (!isEl(n)) continue; if (n.name === "body") return n; const f = find(n.children); if (f) return f; } return null; })(doc.children);
  if (!body) return null;
  let cur: Element = body, parent: Element | null = null;
  for (let d = 0; d < path.length; d++) {
    const next: Element | undefined = cur.children.filter(isEl)[path[d]];
    if (!next || next.name !== tags[d]) return null;
    parent = cur; cur = next;
  }
  const { startIndex: a, endIndex: b } = pos(cur); if (a == null) return null;
  // Void elements (img, br, input) have no end index of their own: the range ends at the closing ">" of the opening tag.
  let end = b != null ? b + 1 : -1;
  if (end < 0) { let q = "", i = a; for (; i < html.length; i++) { const ch = html[i]; if (q) { if (ch === q) q = ""; } else if (ch === '"' || ch === "'") q = ch; else if (ch === ">") break; } end = i + 1; }
  return { start: a, end, el: cur, parent };
}

const onlyChild = (parent: Element, el: Element) => parent.children.every((c) => c === el || (c.type === "text" && !(c as unknown as { data: string }).data.trim()) || c.type === "comment");

/** Removes an element. A list item or link that would be left empty inside its own wrapper (the <li> around a menu link) goes with it. */
export function removeElement(files: DraftFile[], page: string, path: number[], tags: string[]): Res {
  const f = files.find((x) => x.path === page && !x.b64); if (!f) return { ok: false, error: "That page was not found." };
  const r = elementRange(f.content, path, tags); if (!r) return { ok: false, error: "That part of the page could not be found any more. Click it again." };
  if (KEEP.has(r.el.name)) return { ok: false, error: "That part cannot be removed." };
  let { start, end } = r;
  // Climb out of wrappers that only exist for this element: <li><a>…</a></li>.
  let el = r.el, parent = r.parent;
  while (parent && parent.name === "li" && onlyChild(parent, el)) {
    const p = pos(parent); if (p.startIndex == null || p.endIndex == null) break;
    start = p.startIndex; end = p.endIndex + 1; el = parent; parent = parent.parent as Element | null;
  }
  const html = f.content;
  const before = html.slice(0, start).replace(/[ \t]*$/, ""), after = html.slice(end).replace(/^[ \t]*\r?\n/, "");
  return { ok: true, files: files.map((x) => (x === f ? { ...x, content: before + after } : x)) };
}

/** Puts a copy of an element right after itself (a button next to a button, another card, another FAQ entry). Ids in the copy get a suffix. */
export function duplicateElement(files: DraftFile[], page: string, path: number[], tags: string[]): Res {
  const f = files.find((x) => x.path === page && !x.b64); if (!f) return { ok: false, error: "That page was not found." };
  const r = elementRange(f.content, path, tags); if (!r) return { ok: false, error: "That part of the page could not be found any more. Click it again." };
  if (KEEP.has(r.el.name)) return { ok: false, error: "That part cannot be copied." };
  const used = new Set([...f.content.matchAll(/\sid\s*=\s*(["'])([^"']+)\1/gi)].map((m) => m[2]));
  let raw = f.content.slice(r.start, r.end); let n = 0;
  for (const m of [...raw.matchAll(/\sid\s*=\s*(["'])([^"']+)\1/gi)]) {
    const id = m[2]; let next = `${id}-copy${++n}`; while (used.has(next)) next = `${id}-copy${++n}`; used.add(next);
    raw = raw.replace(new RegExp(`(\\sid\\s*=\\s*)(["'])${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\2`, "g"), (_x, p: string, q: string) => `${p}${q}${next}${q}`);
  }
  const inline = /^[ \t]*$/.test(f.content.slice(f.content.lastIndexOf("\n", r.start - 1) + 1, r.start));   // sits alone on its line → copy goes on a new line
  const indent = inline ? f.content.slice(f.content.lastIndexOf("\n", r.start - 1) + 1, r.start) : "";
  const html = f.content.slice(0, r.end) + (inline ? `\n${indent}${raw}` : ` ${raw}`) + f.content.slice(r.end);
  return { ok: true, files: files.map((x) => (x === f ? { ...x, content: html } : x)) };
}

/** Moves an element to another place among its own siblings (dragged in the editor): `to` is the position it ends up at, counting element siblings
    from 0. The element's markup moves as it is, so nothing inside it changes; a stale drag that no longer matches the page is refused. */
export function moveElement(files: DraftFile[], page: string, path: number[], tags: string[], to: number): Res {
  const f = files.find((x) => x.path === page && !x.b64); if (!f) return { ok: false, error: "That page was not found." };
  const r = elementRange(f.content, path, tags); if (!r || !r.parent) return { ok: false, error: "That part of the page could not be found any more. Click it again." };
  if (KEEP.has(r.el.name)) return { ok: false, error: "That part cannot be moved." };
  const sibs = r.parent.children.filter(isEl); const from = sibs.indexOf(r.el);
  if (!Number.isInteger(to) || to < 0 || to >= sibs.length) return { ok: false, error: "There is no such place to move it to." };
  if (to === from) return { ok: true, files };
  const target = sibs[to]; const t = pos(target); if (t.startIndex == null) return { ok: false, error: "That place could not be found." };
  const tEnd = t.endIndex != null ? t.endIndex + 1 : elementRange(f.content, [...path.slice(0, -1), to], [...tags.slice(0, -1), target.name])?.end ?? -1;
  if (tEnd < 0) return { ok: false, error: "That place could not be found." };
  const html = f.content, raw = html.slice(r.start, r.end);
  const at = to > from ? tEnd : t.startIndex;   // after the target when moving down, before it when moving up
  const without = html.slice(0, r.start) + html.slice(r.end);
  const shift = at > r.start ? r.end - r.start : 0;
  const out = without.slice(0, at - shift) + raw + without.slice(at - shift);
  return { ok: true, files: files.map((x) => (x === f ? { ...x, content: out } : x)) };
}

const CONTAINERS = new Set(["div", "section", "article", "aside", "main", "header", "footer", "figure", "li", "ul", "ol", "nav", "form", "p", "span", "a", "label", "blockquote", "td", "th", "button", "h1", "h2", "h3", "h4", "h5", "h6", "summary"]);
/** Boxes that hold a line of text: an icon dropped into one becomes part of the line (a button's arrow, a heading's star). */
const TEXTY = new Set(["a", "button", "p", "span", "label", "li", "summary", "h1", "h2", "h3", "h4", "h5", "h6"]);
/** An icon (an <svg> with no size of its own) dropped into text is sized to the text, sits on its baseline and keeps a small gap, so it does not cover the words. */
export function fitIcon(raw: string): string {
  const m = raw.match(/^<svg\b[^>]*>/i); if (!m) return raw; const tag = m[0];
  if (/\swidth\s*=/i.test(tag) || /\sstyle\s*=\s*["'][^"']*\bwidth\s*:/i.test(tag)) return raw;
  const css = "width:1.1em;height:1.1em;flex:none;vertical-align:-.18em;margin-inline-start:.45em";
  const next = /\sstyle\s*=\s*["']/i.test(tag) ? tag.replace(/(\sstyle\s*=\s*)(["'])/i, (_a, p: string, q: string) => `${p}${q}${css};`) : tag.replace(/^<svg/i, `<svg style="${css}"`);
  return next + raw.slice(tag.length);
}

/** Moves an element into another container anywhere on the same page (a picture dragged out of one section into a box of another):
    it becomes the `at`-th element child of the container (at the end when `at` is past the last child). A container inside the moved
    element itself, or a stale path on either side, is refused. One step in History. */
export function moveElementInto(files: DraftFile[], page: string, path: number[], tags: string[], toPath: number[], toTags: string[], at: number): Res {
  const f = files.find((x) => x.path === page && !x.b64); if (!f) return { ok: false, error: "That page was not found." };
  const html = f.content;
  const r = elementRange(html, path, tags); if (!r || !r.parent) return { ok: false, error: "That part of the page could not be found any more. Click it again." };
  if (KEEP.has(r.el.name)) return { ok: false, error: "That part cannot be moved." };
  const t = elementRange(html, toPath, toTags); if (!t) return { ok: false, error: "The place you dropped it could not be found. Try again." };
  if (!CONTAINERS.has(t.el.name)) return { ok: false, error: "It cannot be put inside that." };
  if (t.start >= r.start && t.start < r.end) return { ok: false, error: "It cannot be put inside itself." };
  const kids = t.el.children.filter(isEl).filter((c) => c !== r.el);
  let ins: number;
  if (Number.isInteger(at) && at >= 0 && at < kids.length) {
    const k = pos(kids[at]).startIndex; if (k == null) return { ok: false, error: "That place could not be found." }; ins = k;
  } else {
    const close = html.lastIndexOf("</", t.end - 1); if (close < t.start) return { ok: false, error: "It cannot be put inside that." }; ins = close;
  }
  if (ins > r.start && ins < r.end) return { ok: false, error: "It cannot be put inside itself." };
  const raw0 = html.slice(r.start, r.end); const raw = r.el.name === "svg" && TEXTY.has(t.el.name) ? fitIcon(raw0) : raw0;
  const out = ins <= r.start ? html.slice(0, ins) + raw + html.slice(ins, r.start) + html.slice(r.end) : html.slice(0, r.start) + html.slice(r.end, ins) + raw + html.slice(ins);
  return out === html ? { ok: true, files } : { ok: true, files: files.map((x) => (x === f ? { ...x, content: out } : x)) };
}
