import { parseDocument } from "htmlparser2";
import type { AnyNode, Element } from "domhandler";

/* Inserts a ready-made section's HTML into a draft page, just before </main> (or </body> if the page has no <main>).
   Uses the same parse-with-position-indices approach as htmledit.ts, so it finds the real closing tag instead of
   guessing with a regex that could match the wrong occurrence in an AI-generated file. */

const isEl = (n: AnyNode): n is Element => n.type === "tag";

/** Puts a section at an exact position in the page (an offset from listSections: the end of one section, or the start of one). */
export function insertAt(html: string, sectionHtml: string, at: number): string {
  return html.slice(0, at) + "\n" + sectionHtml + "\n" + html.slice(at);
}

/** Where a section belongs on a page when the person does not choose a place: "header" replaces the page's header (or goes right after <body>), "footer" replaces its footer
    (or goes right before </body>), "top" goes at the start of the main area. A replaced header or footer is one step in History, so it can be undone. */
export function placeSection(html: string, sectionHtml: string, place: "top" | "header" | "footer"): { html: string; inserted: boolean; replaced: boolean } {
  const doc = parseDocument(html, { withStartIndices: true, withEndIndices: true });
  const found: Record<string, Element[]> = { header: [], footer: [], main: [], body: [] };
  const walk = (n: AnyNode) => { if (!isEl(n)) return; if (n.name in found) found[n.name].push(n); n.children.forEach(walk); };
  doc.children.forEach(walk);
  const span = (e: Element) => ({ start: (e as unknown as { startIndex: number }).startIndex, end: (e as unknown as { endIndex: number }).endIndex + 1 });
  const afterOpen = (e: Element) => { const s = (e as unknown as { startIndex: number | null }).startIndex; const gt = s != null ? html.indexOf(">", s) : -1; return gt < 0 ? null : gt + 1; };
  const hasNav = (e: Element): boolean => e.children.some((c) => isEl(c) && (c.name === "nav" || hasNav(c)));
  if (place === "header" || place === "footer") {
    const old = place === "header" ? (found.header.find(hasNav) ?? found.header[0]) : found.footer[0];
    if (old) { const { start, end } = span(old); if (Number.isFinite(start) && Number.isFinite(end)) return { html: html.slice(0, start) + sectionHtml + html.slice(end), inserted: true, replaced: true }; }
    if (place === "footer") { const at = html.toLowerCase().lastIndexOf("</body>"); if (at >= 0) return { html: html.slice(0, at) + "\n" + sectionHtml + "\n" + html.slice(at), inserted: true, replaced: false }; }
  }
  const anchor = place === "top" ? (found.main[0] ?? found.body[0]) : found.body[0];
  const at = anchor ? afterOpen(anchor) : null;
  if (at == null) return { html, inserted: false, replaced: false };
  return { html: html.slice(0, at) + "\n" + sectionHtml + "\n" + html.slice(at), inserted: true, replaced: false };
}

export function insertSection(html: string, sectionHtml: string): { html: string; inserted: boolean } {
  const doc = parseDocument(html, { withStartIndices: true, withEndIndices: true });
  let target: Element | null = null;
  const walk = (n: AnyNode) => {
    if (target || !isEl(n)) return;
    if (n.name === "main") { target = n; return; }
    n.children.forEach(walk);
  };
  doc.children.forEach(walk);
  if (!target) { const walk2 = (n: AnyNode) => { if (target || !isEl(n)) return; if (n.name === "body") { target = n; return; } n.children.forEach(walk2); }; doc.children.forEach(walk2); }
  if (!target) return { html, inserted: false };
  const t = target as Element;
  const lastChild = t.children[t.children.length - 1] as (AnyNode & { endIndex: number | null }) | undefined;
  let at: number | null = null;
  if (lastChild?.endIndex != null) at = lastChild.endIndex + 1; // right after the last child
  else { // an empty element: insert right after its opening tag's own ">" instead of before it
    const open = (t as unknown as { startIndex: number | null }).startIndex;
    const gt = open != null ? html.indexOf(">", open) : -1;
    at = gt >= 0 ? gt + 1 : null;
  }
  if (at == null) return { html, inserted: false };
  return { html: html.slice(0, at) + "\n" + sectionHtml + "\n" + html.slice(at), inserted: true };
}
