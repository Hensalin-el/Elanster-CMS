import { parseDocument } from "htmlparser2";
import type { AnyNode, Element } from "domhandler";
import type { DraftFile } from "@/db/schema";
import { kitNeeds, pickKit, shipKit } from "./motionkit";
import { mergeAttrs } from "./elementstyle";
import { paintedTokens } from "./sitetokens";

/* THE MOTION KIT ON A COPIED SITE. A site copied from a reference (Framer, Webflow) keeps the reference's markup, and the copy path never added
   the kit: only the small replacement script ran (entrances Framer started hidden, scrolling strips, the phone menu). This puts the kit's
   motion on the copy, reading the page's own structure, and leaves alone everything the replacement script already animates (an element
   Framer starts hidden, or anything inside one), so the two never move the same element:
   - big pictures are uncovered by a mask wipe as they scroll in (direction varied), never logos, icons, avatars or pictures inside the menu;
   - section headings (h1, h2) rise in;
   - a group of three or more siblings of the same kind (cards, menu items, team members) enters one after another;
   - the main buttons drift toward the pointer (at most three per page);
   - a thin reading-progress bar in the site's accent colour runs along the top.
   The kit modules those attributes need are shipped once for the whole site. Code only, no AI; every page stays the same markup otherwise. */

const isEl = (n: AnyNode): n is Element => n.type === "tag";
type Pos = { startIndex: number | null };
const SMALL = /icon|logo|avatar|star|arrow|badge|flag|social|profile|thumb|bullet|check/i;
const NAVLIKE = /nav|menu|header|footer|hamburger|logo/i;
const startsHidden = (el: Element) => /opacity:\s*0(?:\.001)?\s*(;|$)/.test(el.attribs.style ?? "");
const inHidden = (el: Element) => { for (let p: Element | null = el; p; p = p.parent && isEl(p.parent) ? p.parent : null) if (startsHidden(p)) return true; return false; };
const inNav = (el: Element) => { for (let p: Element | null = el; p; p = p.parent && isEl(p.parent) ? p.parent : null) { if (p.name === "nav" || p.name === "header" || p.name === "footer" || NAVLIKE.test(p.attribs["data-framer-name"] ?? "")) return true; } return false; };
const hasKit = (el: Element) => Object.keys(el.attribs).some((a) => /^data-(reveal|stagger|mask|words|magnetic|parallax)$/.test(a));

export function kitForCopy(files: DraftFile[], accent?: string): { files: DraftFile[]; added: Record<string, number> } {
  const added: Record<string, number> = { mask: 0, reveal: 0, stagger: 0, magnetic: 0, progress: 0 };
  let out = files.map((f) => {
    if (f.b64 || !/\.html?$/i.test(f.path)) return f;
    const html = f.content; const doc = parseDocument(html, { withStartIndices: true });
    const edits = new Map<number, Record<string, string>>();
    const mark = (el: Element, attrs: Record<string, string>, kind: string) => { const at = (el as unknown as Pos).startIndex; if (at == null || hasKit(el) || edits.has(at)) return false; edits.set(at, attrs); added[kind]++; return true; };
    const all: Element[] = []; (function walk(ns: AnyNode[]) { for (const n of ns) if (isEl(n)) { all.push(n); walk(n.children); } })(doc.children);
    let dir = 0, buttons = 0; const DIRS = ["up", "left", "right", "up"];
    for (const el of all) {
      if (el.name === "script" || el.name === "style" || inHidden(el)) continue;
      // big pictures: the image's own wrapper gets the wipe
      if (el.name === "img") {
        const w = el.parent && isEl(el.parent) ? el.parent : null; const name = `${el.attribs.alt ?? ""} ${el.attribs.src ?? ""} ${w?.attribs["data-framer-name"] ?? ""}`;
        const size = Math.max(...(el.attribs.sizes ?? "").match(/\d{3,4}(?=px)/g)?.map(Number) ?? [0], Number(el.attribs.width ?? 0));
        if (w && !SMALL.test(name) && !inNav(el) && (size === 0 || size >= 240) && w.name === "div") mark(w, { "data-mask": DIRS[dir++ % DIRS.length] }, "mask");
        continue;
      }
      if ((el.name === "h1" || el.name === "h2") && !inNav(el)) { mark(el, { "data-reveal": "rise" }, "reveal"); continue; }
      if (el.name === "a" && buttons < 3 && /button|cta|btn/i.test(el.attribs["data-framer-name"] ?? el.attribs.class ?? "") && !inNav(el)) { if (mark(el, { "data-magnetic": "" }, "magnetic")) buttons++; continue; }
      // a group: three or more element children with the same Framer name (or the same tag and class)
      const kids = el.children.filter(isEl).filter((k) => k.name !== "script" && k.name !== "style");
      if (kids.length >= 3 && !inNav(el) && !kids.some(startsHidden)) {
        const key = (k: Element) => k.attribs["data-framer-name"] ?? `${k.name}.${(k.attribs.class ?? "").split(/\s+/)[0]}`;
        const same = kids.filter((k) => key(k) === key(kids[0])).length;
        if (same >= 3 && same === kids.length && !kids.some(hasKit) && kids[0].name !== "span" && kids[0].name !== "a") mark(el, { "data-stagger": "rise" }, "stagger");
      }
    }
    if (!edits.size && /data-progress/.test(html)) return f;
    let next = html;
    for (const at of [...edits.keys()].sort((a, b) => b - a)) {
      let q = "", i = at; for (; i < next.length; i++) { const c = next[i]; if (q) { if (c === q) q = ""; } else if (c === '"' || c === "'") q = c; else if (c === ">") break; }
      const tag = next.slice(at, i + 1); const attrs = edits.get(at)!;
      const withVals = Object.fromEntries(Object.entries(attrs).filter(([, v]) => v !== ""));
      let t = Object.keys(withVals).length ? mergeAttrs(tag, withVals) : tag;
      for (const [k, v] of Object.entries(attrs)) if (v === "" && !new RegExp(`\\s${k}(\\s|=|>|/)`).test(t)) t = t.replace(/\s*\/?>$/, (end) => ` ${k}${end}`);
      next = next.slice(0, at) + t + next.slice(i + 1);
    }
    if (!/data-progress/.test(next)) { next = next.replace(/(<body\b[^>]*>)/i, `$1\n<div data-progress aria-hidden="true"></div>`); if (next !== html) added.progress++; }
    return next === f.content ? f : { ...f, content: next };
  });
  const ids = kitNeeds(out.filter((f) => !f.b64 && /\.html?$/i.test(f.path)).map((f) => f.content).join("\n"));
  if (ids.length) {
    out = shipKit(out, pickKit(ids)).files;
    accent ??= paintedTokens(files.filter((f) => !f.b64 && /\.css$/i.test(f.path)).map((f) => f.content).join("\n"))["--primary"];   // the site's own strongest colour
    // the kit reads --accent (and --bg/--ink for its panels); a copied site names its colours differently, so they are given once, before the kit
    if (accent && /^#[0-9a-f]{3,8}$/i.test(accent)) out = out.map((f) => (!f.b64 && f.path === "css/kit.css" && !f.content.includes("--accent:") ? { ...f, content: `:root{--accent:${accent};--on-accent:#fff}\n` + f.content } : f));
  }
  return { files: out, added };
}
