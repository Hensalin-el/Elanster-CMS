import { z } from "zod";
import type { DraftFile } from "@/db/schema";
import { admin, fail, json } from "@/lib/http";
import { SECTION_LIBRARY, findVariant } from "@/lib/sections";
import { ELEMENT_LIBRARY, elementMeta, renderElement } from "@/lib/elements";
import { insertAt, insertSection, placeSection } from "@/lib/sectioninsert";
import { repairPage } from "@/lib/sectionfix";
import { listSections } from "@/lib/sectionstyles";
import { bindTokens, siteTokens } from "@/lib/sitetokens";
import { fillPhotos, sitePhotos } from "@/lib/sitephotos";
import { fillContent, siteFacts } from "@/lib/sitecontent";
type Brief = { brief?: { name?: string; phone?: string; email?: string; address?: string } };
import { draftFields } from "@/lib/draftfields";
import { apply as applyMotion } from "@/lib/motionedit";
import { addKitModules, kitInline, kitNeeds } from "@/lib/motionkit";
import { commitDraft } from "@/lib/drafthistory";
import { loadDraft } from "@/lib/draftcache";

type Ctx = { params: Promise<{ id: string }> };
const find = loadDraft;   // cached: only a changed draft is read again from the database (lib/draftcache.ts)
/** The motion-kit modules the whole library uses, as one inline stylesheet and script, so the picker's previews move like the added section will. */
let previewKit: { css: string; js: string } | null = null;
const kitForPreviews = () => (previewKit ??= kitInline([...new Set(SECTION_LIBRARY.flatMap((t) => t.variants.flatMap((v) => kitNeeds(v.html))))]));

/** What can be inserted: ready-made sections (with their HTML, so the picker can show a live preview of each style) and elements
    (names and the details each asks for; an element's HTML is only built when one is added). */
export const GET = admin<Ctx>(async (req, c) => {
  // the previews are bound to this site's own colour variables, exactly as an added section will be
  const page = new URL(req.url).searchParams.get("page") ?? ""; const cur = await find((await c.params).id);
  const files = (cur?.files ?? []) as DraftFile[]; const tok = cur && page ? siteTokens(files, page) : null; const photos = cur && page ? sitePhotos(files, page).slice(0, 6) : []; /* the picker shows them from small copies it makes of the draft's own files */ const facts = cur && page ? siteFacts(files, page, (cur.source as Brief | null)?.brief) : null;
  return json({
    types: SECTION_LIBRARY.map((t) => ({ key: t.key, label: t.label, cat: t.cat ?? "More", variants: t.variants.map((v, i) => ({ id: v.id, name: v.name, description: v.description, html: fillPhotos(facts ? fillContent(tok ? bindTokens(v.html, tok) : v.html, facts) : v.html, [...photos.slice(i % (photos.length || 1)), ...photos.slice(0, i % (photos.length || 1))]) })) })),
    elements: elementMeta(),
    kit: kitForPreviews(),
  });
}, { superOnly: true });

const body = z.object({
  file: z.string().min(1).max(200), kind: z.enum(["section", "element"]).default("section"),
  type: z.string().min(1).max(40), variant: z.string().min(1).max(10),
  params: z.record(z.string().max(40), z.string().max(400)).default({}),
  after: z.number().int().min(0).max(300).optional(),   // index of the section (from drafts/[id]/styles GET) to insert after; left out = end of the page
});
/** Adds one section or element to a draft page: right after the chosen section, or at the end of the page's main area. One step in History. */
export const PUT = admin<Ctx>(async (req, c) => {
  const cur = await find((await c.params).id); if (!cur) return fail("Not found", 404);
  const d = body.parse(await req.json());
  const files = cur.files as DraftFile[];
  const file = files.find((f) => f.path === d.file); if (!file || file.b64) return fail("That page was not found", 404);

  let snippet: string; let extra: { path: string; content: string }[] = []; let what: string;
  if (d.kind === "element") {
    const r = renderElement(d.type, d.variant, d.params, new Set(files.map((f) => f.path)));
    if ("error" in r) return fail(r.error, 422);
    snippet = r.html; extra = r.files; what = ELEMENT_LIBRARY.find((t) => t.key === d.type)?.label ?? "element";
  } else {
    const v = findVariant(d.type, d.variant); if (!v) return fail("That section was not found", 404);
    snippet = v.html; what = SECTION_LIBRARY.find((t) => t.key === d.type)?.label ?? "section";
  }

  snippet = bindTokens(snippet, siteTokens(files, d.file));
  if (d.kind === "section") snippet = fillContent(fillPhotos(snippet, sitePhotos(files, d.file)), siteFacts(files, d.file, (cur.source as Brief | null)?.brief));   // this site's photos, name, contact details and pages   // the site's own photos in the new block's picture frames   // the block uses this site's own colour variables, not our blue fallbacks
  let html: string; let where = "";
  if (d.after !== undefined) {
    const sec = listSections(file.content)[d.after]; if (!sec) return fail("That place on the page was not found. Reload and try again.", 404);
    html = insertAt(file.content, snippet, sec.kind === "footer" ? sec.start : sec.end);   // never after the footer: the new block goes above it
    where = sec.kind === "footer" ? ` above the footer` : ` after “${sec.label.slice(0, 28)}”`;
  } else {
    // a navbar or footer replaces the page's own (one step in History, so it can be undone); a hero goes to the top of the main area
    const place = d.kind === "section" ? SECTION_LIBRARY.find((t) => t.key === d.type)?.place : undefined;
    if (place) {
      const r = placeSection(file.content, snippet, place);
      if (!r.inserted) return fail("Could not find a place to add it on that page", 422);
      html = place === "header" ? repairPage(d.file, r.html).html : r.html;   // the new header's skip link needs an id on the page's main area
      where = r.replaced ? ` (replacing the old ${place})` : place === "top" ? " at the top" : "";
    } else {
      const r = insertSection(file.content, snippet);
      if (!r.inserted) return fail("Could not find a place to add it on that page", 422);
      html = r.html;
    }
  }
  let nextFiles: DraftFile[] = [...files.map((f) => (f.path === d.file ? { ...f, content: html } : f)), ...extra.map((e) => ({ path: e.path, content: e.content }))];
  // A section from the library comes in animated, like the rest of a finished site: its items slide up one after another as it scrolls
  // into view (the editor's own animation, so the Animation panel can change or remove it). Navbars and footers stay still.
  const needs = kitNeeds(snippet);
  if (d.kind === "section" && !needs.length && !SECTION_LIBRARY.find((t) => t.key === d.type)?.place?.match(/header|footer/)) {
    const at = html.indexOf(snippet); const idx = at < 0 ? -1 : listSections(html).findIndex((s) => s.start === at);
    if (idx >= 0) { const r = applyMotion(nextFiles, d.file, { section: idx }, "slide-up", { trigger: "scroll", distance: 28, stagger: 90, once: true }, { children: true }); if (r.ok) nextFiles = r.files; }
  }
  // a section that drives motion-kit modules (word-by-word headings, staggered rows, masks, counters, a carousel...) brings them along, keeping the site's other modules
  if (needs.length) nextFiles = addKitModules(nextFiles, needs);
  await commitDraft(cur, nextFiles, `Added ${what.toLowerCase()}${where}`);
  return json({ ok: true, files: nextFiles, textFields: draftFields(nextFiles) });
}, { superOnly: true });

