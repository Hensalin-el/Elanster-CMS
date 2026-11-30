import { defaultKitIds, kitLinks, kitSkills, MAX_KIT_CHARS } from "./designkits";
import { loadSkills, skillsRubric } from "./skillsource";
import { findVariant, SECTION_LIBRARY } from "./sections";

/* Connects the parts that used to sit apart from the builds:
   - kitRubric: the design kits (GitHub rules and the studio standards) as text for a build's system prompt (before, only the /ai wizard read them);
   - layoutMenu / layoutsFor: the ready section layouts (the same tested designs as the editor's "Add to the page") offered to the planner by id, and handed to the page
     writer as a starting structure, so a page is composed from tested components instead of every section being written from nothing. */

/** The chosen kits (the defaults when none are named) as one rubric. Never throws: when GitHub cannot be reached the built-in standards still apply. */
export async function kitRubric(ids: string[] = defaultKitIds()): Promise<{ text: string; note: string }> {
  const links = kitLinks(ids).join("\n");
  const read = links ? await loadSkills(links, { maxLinks: 8, maxSkills: 8, maxTotal: MAX_KIT_CHARS }).catch(() => ({ skills: [], notes: [] as string[] })) : { skills: [], notes: [] as string[] };
  const all = [...kitSkills(ids), ...read.skills];
  return all.length ? { text: skillsRubric(all), note: `Design kits used: ${all.map((k) => k.name).join(", ")}.` } : { text: "", note: "" };
}

/** The section layouts the planner may name (the header and footer are written with the shared design, so they are not offered here). */
export const layoutMenu = (): string =>
  SECTION_LIBRARY.filter((t) => t.key !== "navbar" && t.key !== "footer").map((t) => `- ${t.key}: ${t.variants.map((v) => `${v.id} (${v.name})`).join("; ")}`).join("\n");

const TOKEN = /\[\s*([a-z]+)\s*:\s*([a-z]x?\d+[dt]?)\s*\]/gi;   // h3, and the showcase (hx2) and brand-tone (h1d, w2t) designs

/** The layout ids a page's section lines name, as "[type:id]". Unknown ids are ignored. */
export function layoutIds(sections: string[]): { type: string; id: string }[] {
  const out: { type: string; id: string }[] = [];
  for (const s of sections) for (const m of s.matchAll(TOKEN)) { const type = m[1].toLowerCase(), id = m[2].toLowerCase(); if (findVariant(type, id) && !out.some((o) => o.type === type && o.id === id)) out.push({ type, id }); }
  return out;
}

/** The markup of the layouts a page names, as a starting structure for the page writer. Empty when the page names none. */
export function layoutsFor(sections: string[]): string {
  const ids = layoutIds(sections).slice(0, 4); if (!ids.length) return "";
  return `READY LAYOUTS FOR THIS PAGE (tested and accessible section designs chosen by the plan). Start each named section from its markup: keep its structure, its landmarks and its states, but use THIS site's own classes and custom properties instead of the inline styles, and replace every placeholder with the client's real content:\n` +
    ids.map(({ type, id }) => { const v = findVariant(type, id)!; return `[${type}:${id}] ${v.name}\n${v.html.replace(/\s+/g, " ").trim()}`; }).join("\n\n");
}

/** The text that tells the planner about the layouts and how to name one. */
export const layoutPlanText = (): string =>
  `READY LAYOUTS (tested, accessible section designs). When a section fits one, write its id first on the section line, like "[hero:h3] hero: ...", and the page writer will start from that markup. Choose what fits the reference and the content; use different layouts for neighbouring sections:\n${layoutMenu()}`;
