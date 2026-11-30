import { parseDocument } from "htmlparser2";
import type { AnyNode, Element } from "domhandler";
import type { DraftFile } from "@/db/schema";
import { htmlPages } from "./pagemanager";

/* SECTION CHECKS: the rules of sectionrules.ts that can be tested in the files themselves, with no AI and no tokens: a labelled nav with a skip link and a working menu
   button, a hero with a short h1 and one to three actions, button-style FAQs wired for the keyboard, a footer with links on every page, and no "Learn more" buttons.
   Each result says which page and what to change, so the fix loop can send exactly that to the fixer. A warning is a prompt to look, not a ban. */

type Result = { id: string; group: "Design"; status: "ok" | "warn"; label: string; detail: string };
const isEl = (n: AnyNode): n is Element => n.type === "tag";
const walk = (ns: AnyNode[], f: (e: Element) => void) => { for (const n of ns) { if (!isEl(n)) continue; f(n); walk(n.children, f); } };
const all = (root: AnyNode[]) => { const out: Element[] = []; walk(root, (e) => out.push(e)); return out; };
const text = (e: AnyNode): string => (e.type === "text" ? (e as unknown as { data: string }).data : isEl(e) ? e.children.map(text).join(" ") : "").replace(/\s+/g, " ").trim();
const attr = (e: Element, k: string) => e.attribs?.[k];
const inside = (e: Element, tag: string): boolean => { for (let p = e.parent as Element | null; p; p = p.parent as Element | null) if (p.name === tag) return true; return false; };
const VAGUE = /^(learn more|read more|click here|discover|explore|find out more|submit)\.?$/i;

function analyse(files: DraftFile[]): { out: Result[]; raw: Record<string, string[]> } {
  const pages = htmlPages(files).map((f) => ({ path: f.path, els: all(parseDocument(f.content).children) }));
  const out: Result[] = []; const raw: Record<string, string[]> = {};
  const add = (id: string, label: string, problems: string[], ok: string) => { raw[`section-${id}`] = problems; out.push({ id: `section-${id}`, group: "Design", status: problems.length ? "warn" : "ok", label, detail: problems.length ? problems.slice(0, 6).join(" ") + (problems.length > 6 ? ` (and ${problems.length - 6} more)` : "") : ok }); };

  // NAVBAR: a nav with a name, a skip link before it, and (for four or more links) a menu button that says whether it is open
  const nav: string[] = [];
  for (const p of pages) {
    const navs = p.els.filter((e) => e.name === "nav" && !inside(e, "footer"));
    if (!navs.length) { nav.push(`${p.path}: no <nav> landmark for the main menu.`); continue; }
    const main = navs[0]; const links = all(main.children).filter((e) => e.name === "a").length;
    if (!attr(main, "aria-label") && !attr(main, "aria-labelledby")) nav.push(`${p.path}: the main <nav> has no aria-label.`);
    const firstNav = p.els.indexOf(main);
    if (!p.els.slice(0, firstNav).some((e) => e.name === "a" && /^#/.test(attr(e, "href") ?? "") && /skip/i.test(text(e)))) nav.push(`${p.path}: no "Skip to content" link before the nav.`);
    if (links >= 4 && !p.els.some((e) => (e.name === "button" && attr(e, "aria-expanded") !== undefined) || e.name === "details")) nav.push(`${p.path}: ${links} nav links but no menu button with aria-expanded for phones.`);
  }
  add("navbar", "Navbar is labelled and usable", nav, "Every page has a labelled nav, a skip link and a menu button where needed.");

  // HERO: the first page's h1 is short and the opening block offers one to three actions
  const home = pages.find((p) => /^index\.html?$/i.test(p.path)) ?? pages[0]; const hero: string[] = [];
  if (home) {
    const h1 = home.els.find((e) => e.name === "h1");
    if (h1) {
      const words = text(h1).split(/\s+/).filter(Boolean).length;
      if (words > 12) hero.push(`${home.path}: the h1 has ${words} words; a hero headline is about seven (never over twelve).`);
      // the opening block: the nearest section, a header without a nav, or a hero-named box around the h1 (at most six levels up); else the h1's own parent
      let region: Element = (h1.parent as Element | null) ?? h1;
      for (let p = h1.parent as Element | null, d = 0; p && d < 6 && !["body", "main", "html"].includes(p.name); p = p.parent as Element | null, d++) {
        if (p.name === "section" || (p.name === "header" && !all(p.children).some((e) => e.name === "nav")) || /hero|banner|intro|masthead|opening/i.test(`${attr(p, "class") ?? ""} ${attr(p, "id") ?? ""}`)) { region = p; break; }
      }
      const actions = all(region.children).filter((e) => (e.name === "a" || e.name === "button") && !inside(e, "nav")).length;
      // a block with a dozen or more actions is a wrapper around the whole page (a copied site), not a hero: no verdict rather than a false alarm
      if (actions <= 12) {
        if (actions === 0) hero.push(`${home.path}: the opening block has no action (a link or a button).`);
        else if (actions > 3) hero.push(`${home.path}: the opening block has ${actions} actions; keep one main action and at most one more.`);
      }
    }
  }
  add("hero", "Hero is short and has one main action", hero, "The opening headline is short and the actions are few.");

  // FAQ: a button that opens an answer says whether it is open and which answer it controls
  const faq: string[] = []; let faqSeen = false;
  for (const p of pages) for (const b of p.els.filter((e) => e.name === "button" && attr(e, "aria-expanded") !== undefined && !inside(e, "nav") && !inside(e, "header"))) {
    faqSeen = true; if (!attr(b, "aria-controls")) faq.push(`${p.path}: the button "${text(b).slice(0, 40)}" has aria-expanded but no aria-controls.`);
  }
  add("faq", "Disclosure buttons are wired", faq, faqSeen ? "Question buttons have aria-expanded and aria-controls." : "No button-style FAQ (details/summary or plain text is fine).");

  // FOOTER: every page has one with real links
  const foot: string[] = [];
  for (const p of pages) { const f = p.els.find((e) => e.name === "footer"); if (!f) foot.push(`${p.path}: no <footer>.`); else if (all(f.children).filter((e) => e.name === "a").length < 2) foot.push(`${p.path}: the footer has fewer than two links.`); }
  add("footer", "Footer is on every page with links", foot, "Every page has a footer with links.");

  // VAGUE ACTIONS: buttons and links that say nothing about what happens
  const vague: string[] = [];
  for (const p of pages) { const hit = p.els.filter((e) => (e.name === "a" || e.name === "button") && VAGUE.test(text(e))); if (hit.length) vkids(hit, p.path, vague); }
  add("actions", "Buttons say what happens", vague, "No button says only “Learn more”, “Read more” or “Discover”.");
  // HOME PAGE: a full first page (at least 10 sections between the header and the footer)
  const homePage = pages.find((p) => p.path === "index.html");
  const homeCount = homePage ? homePage.els.filter((e) => e.name === "section" && !inside(e, "section") && !inside(e, "header") && !inside(e, "footer")).length : 0;
  if (homePage) add("home-length", "Home page has at least 10 sections", homeCount < 10 ? [`index.html has ${homeCount} sections; a full home page has at least 10 (each service on its own, times and place, how it works, why choose you, photos, questions, visit and contact, a closing invitation), made only from real content.`] : [], `index.html has ${homeCount} sections.`);
  return { out, raw };
}

/** The checks, one result each (the detail lists the first six problems). */
export const sectionChecks = (files: DraftFile[]): Result[] => analyse(files).out;
/** Every single problem, by check id: for measuring how much a repair really fixed. */
export const sectionProblems = (files: DraftFile[]): Record<string, string[]> => analyse(files).raw;

function vkids(hit: Element[], path: string, into: string[]) { into.push(`${path}: ${hit.length} link or button says only “${text(hit[0])}”; say what the visitor gets (for example “Plan your visit”).`); }
