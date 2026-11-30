/* SECTION RULES: one short card per section type, given to the AI only for the sections a page really has (plus the navbar and footer, which every page has).
   The master prompt (skills.ts) holds the whole craft; these cards add what a page's own sections need and what sectioncheck.ts can verify in code, so the rules and
   the checks stay one list. Every card ends with "Beat the reference": the reference decides the structure, the card says what to do better than references usually do.
   The cards are written in the studio's own words from the rules of the design kits (designkits.ts) and the studio's standards; they never override the client's facts. */

export type SectionKey = "navbar" | "hero" | "header" | "how" | "features" | "proof" | "pricing" | "faq" | "cta" | "contact" | "gallery" | "team" | "footer";
type Card = { key: SectionKey; name: string; match: RegExp; rules: string[] };

/** What a page plan calls a section ("hero", "services-overview", "process", "faq", "page-header"...) → the card it needs. Order matters: the first match wins. */
const CARDS: Card[] = [
  { key: "navbar", name: "NAVBAR", match: /^$/, rules: [
    "One header landmark holding a nav with an aria-label: the name or logo on the left, at most 5 or 6 links, one visible action on the right. The same words and order on every page; the current page has aria-current=\"page\".",
    "A skip link comes first. On phones the menu is a real button with aria-expanded and aria-controls, opens and closes by keyboard (Escape closes), closes when a link is tapped, and every target is at least 44px.",
    "Opaque or condensing once scrolled; at most one blurred surface on the whole page; no mega-menu on a small site.",
    "Beat the reference: make the current page and the main action obvious, and give links readable contrast." ] },
  { key: "hero", name: "HERO", match: /hero|banner|opening|welcome-hero/i, rules: [
    "One h1 of about seven words (never over twelve), one sentence under it, one main action and at most one second action, all visible on the first screen at 390x844 and 1440x900.",
    "The first screen shows something real: the client's own picture, the product or a fact from the brief. No stock imagery for software and no invented numbers.",
    "Text sits on a solid panel or a calm area of the picture; the hero picture loads eagerly with width and height; the height uses svh, not vh.",
    "Motion: one load sequence (header, h1 by line or word at 60 to 90ms, sub-line, buttons) and at most one slow ambient movement. Both are off for reduced motion.",
    "Beat the reference: a clearer value claim, and a button label that says what the visitor gets." ] },
  { key: "header", name: "PAGE HEADER (inner pages)", match: /page[-\s]?header|page[-\s]?intro|title[-\s]?band/i, rules: [
    "The page's h1, one line of summary, and optionally a breadcrumb. Not a second hero: keep it short so the content starts on the first screen.",
    "Beat the reference: no decorative band that pushes the content below the fold on a phone." ] },
  { key: "how", name: "HOW IT WORKS", match: /process|\bsteps?\b|how[-\s]?it|timeline|journey|workflow/i, rules: [
    "Real steps from the brief in an ordered list: three to five, each a noun-led title plus one sentence. Number them only because they are in order.",
    "Use a different composition from the features section (stepper, timeline or tabs); on phones the steps stack in order.",
    "Motion: reveal each step as it enters, or highlight the active step while scrolling. Without JavaScript every step is visible.",
    "Beat the reference: say what the visitor does and what they get at each step, not what the company does." ] },
  { key: "features", name: "SERVICES / FEATURES", match: /service|feature|\boffers?\b|what[-\s]?we|ministr|\bprogram(me)?s?\b|benefit|\bproducts?\b/i, rules: [
    "Group by what the visitor cares about; one idea per item; six at most. Vary the layout (split, ruled list, bento); never three identical icon-in-a-circle cards.",
    "Use the real details from the brief (a price, a time, a named service). Drop an item rather than invent one.",
    "Beat the reference: make each item specific enough that it could not sit on a competitor's page." ] },
  { key: "proof", name: "PROOF (testimonials, logos, numbers)", match: /testimonial|\btrust|proof|\breviews?\b|\blogos?\b|\bstats?\b|\bnumbers\b|\bresults\b/i, rules: [
    "Only real, attributed material from the brief: a quote with a name and role, a count, a founding year. No stat strips with invented numbers, no logo wall of companies that are not clients. When the brief gives none, leave the section out.",
    "One strong quote beats three weak ones; keep quotes short enough to read at a glance.",
    "Beat the reference: put the proof next to the claim it supports instead of in a separate band." ] },
  { key: "pricing", name: "PRICING", match: /pric|\bplans?\b(?!\s+(?:your|a|the|my|our|ahead)\b)|tariff|\bpackages?\b/i, rules: [
    "Each plan shows the price, the period, up to six included items and one action. At most one plan is marked recommended, in words and not by colour alone. Real prices only; otherwise a contact action.",
    "A feature comparison is a real table with header cells and a caption. Put the billing note directly under the plans.",
    "Beat the reference: make the difference between plans readable in five seconds." ] },
  { key: "faq", name: "FAQ", match: /faq|question|\bask\b|before you come/i, rules: [
    "Four to eight questions written in the visitors' own words from the brief; answers under 60 words with a link to the page that holds more.",
    "Use details and summary, or buttons with aria-expanded and aria-controls that Enter and Space toggle. The answers stay readable without JavaScript.",
    "Beat the reference: lead with the questions that stop a visitor from acting (price, time, trust)." ] },
  { key: "cta", name: "CALL TO ACTION BAND", match: /\bcta\b|call[-\s]?to[-\s]?action|closing|get[-\s]?started|\bjoin\b/i, rules: [
    "One sentence that states the benefit and one button whose label says what happens, using the same main-action words as the nav and the hero.",
    "It follows the proof and never precedes it. Text on a coloured band reaches 7:1. No countdowns and no invented urgency.",
    "Beat the reference: one action, not three." ] },
  { key: "contact", name: "CONTACT / FORM", match: /contact|\bform\b|\bmaps?\b|\bvisit\b|directions|enquir|booking|find[-\s]?us|get[-\s]?in[-\s]?touch|send a message/i, rules: [
    "The real phone, email and address from the brief as tel: and mailto: links, and the map as a link. Never the reference's details.",
    "A form only if it can go somewhere (a mailto or the client's own address): labelled fields with the right type and autocomplete, inline error text, and no promised reply time unless given.",
    "Beat the reference: show the quickest way to reach the client first, then the form." ] },
  { key: "gallery", name: "GALLERY / PICTURES", match: /gallery|photo|portfolio|\bwork\b|showcase|moments/i, rules: [
    "One aspect ratio per row, set with aspect-ratio and object-fit; width and height on every picture; lazy loading below the fold; alt text that describes the picture.",
    "Captions only when real. A lightbox only if it works by keyboard and returns focus on close.",
    "Beat the reference: smaller files and no layout shift." ] },
  { key: "team", name: "TEAM / PEOPLE", match: /\bteam\b|\bpeople\b|\bstaff\b|leader|pastor|founder|about[-\s]?us\b/i, rules: [
    "Only people the brief names and who agreed to be shown. One portrait ratio; name, role and one line each. No invented biographies.",
    "With no portrait, use a tinted frame with initials, never a stock face.",
    "Beat the reference: a short human line per person beats a long biography." ] },
  { key: "footer", name: "FOOTER", match: /^$/, rules: [
    "The name and a one-line description, link groups that reuse the nav words, legal links, and the real contact details, identical on every page.",
    "Repeat the main action once. A quiet colour field (dark is allowed). No invented awards and no sign-off jokes.",
    "Beat the reference: add what visitors look for at the bottom of a page (hours, address, privacy) before decoration." ] },
];

const ALWAYS: SectionKey[] = ["navbar", "footer"];
export const SECTION_KEYS = CARDS.map((c) => c.key);

/** The card keys a list of section names needs, in page order; the navbar and the footer are always included. */
export function sectionKeys(names: string[]): SectionKey[] {
  const found = new Set<SectionKey>();
  // a plan describes a section as "<role>: <layout>: <content>": only the role says what the section is (the content can mention anything, such as "Plan your visit")
  for (const n of names) { const text = n.replace(/^\s*\[[^\]]*\]\s*/, ""); const role = text.includes(":") ? text.split(":")[0] : text; const hit = (t: string) => CARDS.find((x) => x.match.source !== "^$" && x.match.test(t)); const c = hit(role) ?? (role !== n ? hit(n) : undefined); if (c) found.add(c.key); }
  const order = (k: SectionKey) => CARDS.findIndex((c) => c.key === k);
  return [...ALWAYS, ...[...found].filter((k) => !ALWAYS.includes(k))].sort((a, b) => order(a) - order(b));
}

/** The rule text for the sections of a page (or of a whole site). Empty names still give the navbar and the footer. */
export function sectionRulesText(names: string[]): string {
  const keys = sectionKeys(names); const cards = CARDS.filter((c) => keys.includes(c.key));
  return `SECTION RULES (for the sections this site has; they add to the skills above, never override the client's facts, and the checks at the end test several of them)\n` +
    cards.map((c) => `${c.name}\n${c.rules.map((r) => `- ${r}`).join("\n")}`).join("\n");
}
