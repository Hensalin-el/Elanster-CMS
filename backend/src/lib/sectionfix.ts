import type { DraftFile } from "@/db/schema";
import { htmlPages } from "./pagemanager";

/* SECTION REPAIR: the section problems that code can fix with certainty, fixed in code. No AI is called, so it costs nothing, gives the same result every time, and
   the problem never reaches the fix loop. It only adds what is missing and never removes or rewrites anything the page already has:
   - the main nav gets aria-label="Main" when it has no name;
   - a "Skip to content" link is added right after <body> (with the small style it needs) when the page has none, and the <main> gets id="main" if it has no id;
   - a button that has aria-expanded but no aria-controls gets one, pointing at the element right after it (which gets an id if it has none).
   What code cannot know (a menu button's behaviour, a hero headline, a missing footer, what a button should say) stays with the checks (sectioncheck.ts) and the AI fixer. */

const SKIP_CSS = `<style data-skip>.skip-link{position:absolute;left:-9999px;top:0;z-index:1000;padding:10px 14px;background:#111;color:#fff;font:600 14px/1.2 system-ui,sans-serif;text-decoration:none}.skip-link:focus{left:8px;top:8px;outline:2px solid currentColor;outline-offset:2px}</style>`;
const hasAttr = (tag: string, name: string) => new RegExp(`\\s${name}\\s*=`, "i").test(tag);
const insideFooter = (html: string, at: number) => { for (const m of html.matchAll(/<footer\b[\s\S]*?<\/footer>/gi)) if (at > m.index! && at < m.index! + m[0].length) return true; return false; };

/** Whether this HTML already holds a "skip to content" link (a link to an on-page id whose text starts with "skip"). */
export const hasSkipLink = (html: string): boolean => /<a\b[^>]*href\s*=\s*["']#[^"']*["'][^>]*>\s*(?:<[^>]+>\s*)*skip/i.test(html);

export type RepairResult = { files: DraftFile[]; fixed: string[] };

/** The page with the repairs applied, and what was done (empty when nothing was needed). */
export function repairPage(path: string, html: string): { html: string; fixed: string[] } {
  const fixed: string[] = []; let out = html;

  // 1. the main nav has a name
  for (const m of out.matchAll(/<nav\b[^>]*>/gi)) {
    if (insideFooter(out, m.index!)) continue;
    if (!hasAttr(m[0], "aria-label") && !hasAttr(m[0], "aria-labelledby")) { const at = m.index! + 4; out = out.slice(0, at) + ' aria-label="Main"' + out.slice(at); fixed.push(`${path}: gave the main nav a name (aria-label="Main").`); }
    break;   // only the first nav outside the footer is the main one
  }

  // 2. a skip link, and a place for it to go
  const firstNav = out.search(/<nav\b/i);
  const before = firstNav < 0 ? out : out.slice(0, firstNav);
  const hasSkip = /<a\b[^>]*href\s*=\s*["']#[^"']*["'][^>]*>\s*(?:<[^>]+>\s*)*skip/i.test(before);
  const body = /<body\b[^>]*>/i.exec(out);
  // where the skip link goes: the <main>, or on a page without one the first section or block after the header or the nav
  const main = /<main\b[^>]*>/i.exec(out) ?? (() => { const from = Math.max(out.search(/<\/header>/i), out.search(/<\/nav>/i)); if (from < 0) return null; const m = /<(?:section|article|div)\b[^>]*>/i.exec(out.slice(from)); return m ? Object.assign([m[0]] as unknown as RegExpExecArray, { index: from + m.index! }) : null; })();
  // a skip link that already exists must point at something: give its target an id on the main area when the page has no such id
  const skipTo = /<a\b[^>]*href\s*=\s*["']#([^"']+)["'][^>]*>\s*(?:<[^>]+>\s*)*skip/i.exec(before)?.[1];
  if (hasSkip && skipTo && main && !new RegExp(`\\sid\\s*=\\s*["']${skipTo.replace(/[^\w-]/g, "")}["']`, "i").test(out) && !hasAttr(main[0], "id")) {
    const nameLen0 = /^<(\w+)/.exec(main[0])![1].length + 1;
    out = out.slice(0, main.index! + nameLen0) + ` id="${skipTo}"` + out.slice(main.index! + nameLen0);
    fixed.push(`${path}: gave the skip link a place to land (id="${skipTo}").`);
  }
  if (!hasSkip && body && main) {
    const mainTag = main[0]; const id = /\sid\s*=\s*["']([^"']+)["']/i.exec(mainTag)?.[1] ?? "main";
    const nameLen = /^<(\w+)/.exec(mainTag)![1].length + 1;
    if (!hasAttr(mainTag, "id")) out = out.slice(0, main.index! + nameLen) + ' id="main"' + out.slice(main.index! + nameLen);
    const b = /<body\b[^>]*>/i.exec(out)!; const at = b.index! + b[0].length;
    out = out.slice(0, at) + `<a class="skip-link" href="#${id}">Skip to content</a>` + out.slice(at);
    if (!/data-skip/.test(out)) out = /<\/head>/i.test(out) ? out.replace(/<\/head>/i, `${SKIP_CSS}</head>`) : out;
    fixed.push(`${path}: added a "Skip to content" link.`);
  }

  // 3. a disclosure button names the answer it opens
  let n = 0; const used = new Set([...out.matchAll(/\sid\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]));
  const next = () => { let id: string; do { id = `faq-answer-${++n}`; } while (used.has(id)); used.add(id); return id; };
  out = out.replace(/(<button\b[^>]*>)((?:(?!<\/button>)[\s\S])*<\/button>\s*)(<(?:div|p|section|dd|ul)\b)([^>]*>)/gi, (all, btn: string, mid: string, open: string, rest: string) => {
    if (!hasAttr(btn, "aria-expanded") || hasAttr(btn, "aria-controls")) return all;
    const existing = /\sid\s*=\s*["']([^"']+)["']/i.exec(rest)?.[1]; const id = existing ?? next();
    fixed.push(`${path}: linked a disclosure button to its answer (aria-controls="${id}").`);
    return `${btn.replace(/>$/, ` aria-controls="${id}">`)}${mid}${open}${existing ? "" : ` id="${id}"`}${rest}`;
  });
  return { html: out, fixed };
}

/** Repairs every page of a site. Files that are not HTML pages are returned as they are. */
export function repairSections(files: DraftFile[]): RepairResult {
  const pages = new Set(htmlPages(files).map((f) => f.path)); const fixed: string[] = [];
  const out = files.map((f) => { if (!pages.has(f.path)) return f; const r = repairPage(f.path, f.content); if (r.html === f.content) return f; fixed.push(...r.fixed); return { ...f, content: r.html }; });
  return { files: out, fixed };
}
