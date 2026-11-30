import { z } from "zod";
import { admin, fail, json } from "@/lib/http";
import { hit } from "@/lib/ratelimit";
import { briefSchema, buildDesign } from "@/lib/aibrief";
import { checkFiles, generateSite, hasAiKey } from "@/lib/aisite";
import { buildMasterPrompt, MASTER_SYSTEM } from "@/lib/masterprompt";
import { completeSite } from "@/lib/sitecomplete";
import { kitLinks, kitSkills, MAX_KIT_CHARS } from "@/lib/designkits";
import { loadSkills, skillsRubric } from "@/lib/skillsource";
import { repairSections } from "@/lib/sectionfix";
import { bindContacts } from "@/lib/contactbind";
import { findStockPhotos } from "@/lib/stockphotos";
import { photoQueries } from "@/lib/prompts";

export const maxDuration = 300;
// `kits` are ids from designkits.ts (pinned GitHub design skills); `skills` are extra GitHub links the person typed. Both are read as design guidance only.
const body = z.object({ brief: briefSchema, kits: z.array(z.string().max(40)).max(12).default([]), skills: z.string().trim().max(1500).default(""), previous: z.object({ files: z.array(z.object({ path: z.string().max(100), content: z.string().max(4_000_000), b64: z.boolean().optional() })).max(80), feedback: z.string().trim().min(3).max(1500) }).optional() });

/** Builds the website with AI (or changes the last result when `previous` is given). Nothing is saved yet: the person looks at it first. */
export const POST = admin(async (req, _c, user) => {
  if (!hasAiKey()) return fail("The AI is not connected yet. Add GEMINI_API_KEY (free) or ANTHROPIC_API_KEY to the backend settings.", 422);
  const d = body.parse(await req.json());
  if (await hit(`generate:${user.id}`, 12, 3_600_000)) return fail("Limit reached: 12 AI websites or changes per hour. Try again later.", 429);
  let previous = d.previous;
  // Pictures are never sent to the AI (they are base64 and would only cost tokens); the draft keeps them (drafts/[id] PUT).
  if (previous) { const text = previous.files.filter((f) => !f.b64 && !/^images\//i.test(f.path) && !/\.(png|jpe?g|webp|gif|avif|ico|woff2?|ttf|otf|mp4)$/i.test(f.path));
    const c = checkFiles(text); if (!c.ok) return fail(c.error, 422); previous = { files: c.files, feedback: previous.feedback }; }
  // One short master prompt (masterprompt.ts) for both a new site and a change.
  try {
    // Design kits (GitHub design skills) go into the system prompt of a NEW site only: a change request keeps the cost and the look of the first build.
    let system = MASTER_SYSTEM; const kitNotes: string[] = [];
    if (!previous) {
      const links = [...kitLinks(d.kits), ...d.skills.split(/[\s,]+/).filter(Boolean)].join("\n");
      const read = links ? await loadSkills(links, { maxLinks: 8, maxSkills: 8, maxTotal: MAX_KIT_CHARS }) : { skills: [], notes: [] as string[] };
      const all = [...kitSkills(d.kits), ...read.skills];   // the built-in standards first, then what was read from GitHub
      if (all.length) { system = `${MASTER_SYSTEM}\n\n${skillsRubric(all)}`; kitNotes.push(`Design kits used: ${all.map((k) => k.name).join(", ")}.`); }
      kitNotes.push(...read.notes.filter((n) => !/^Skills read for the final review/.test(n)));
    }
    // a new site gets free online photos that fit the kind of business (CC0, filtered like every build); software and shops get none (product screens instead)
    const photos: { path: string; content: string; b64: true }[] = []; const credits: string[] = [];
    if (!previous) for (const q of photoQueries(d.brief.kind)) {
      if (photos.length >= 6) break;
      try { for (const p of await findStockPhotos(q, 3, d.brief.kind)) { if (photos.length >= 6 || photos.some((x) => x.content === p.content)) continue; const ext = p.path.split(".").pop() ?? "jpg"; photos.push({ path: `images/online-${photos.length + 1}.${ext}`, content: p.content, b64: true }); credits.push(p.credit); } } catch { /* a failed search leaves the site without that photo */ }
    }
    const assetNotes = photos.map((p, i) => `- ${p.path}: a free online photo that fits this kind of business (${credits[i]?.split(" by ")[0]?.slice(0, 80) ?? "photo"})`);
    const files = [...await generateSite(buildMasterPrompt({ brief: d.brief, design: buildDesign(d.brief), assetNotes, hasStockPhotos: photos.length > 0 }), previous, system),
      ...(previous ? [] : photos), ...(credits.length ? [{ path: "images/CREDITS.txt", content: Buffer.from(`Free online photos used on this site (CC0 / public domain):\n${credits.join("\n")}\n`).toString("base64"), b64: true as const }] : [])];
    if (photos.length) kitNotes.push(`${photos.length} free online photos were added (not AI pictures); replace them with your own when you have them.`);
    if (previous) return json({ files });   // a change request keeps exactly what the AI returned
    const done = await completeSite(files, d.brief);   // a new site: pages the AI left out are written afterwards
    const bound = bindContacts(done.files, d.brief);   // the client's own phone, email, map and social links are set by code: the AI is never trusted with them
    const fixed = repairSections(bound.files);   // what code can fix with certainty (nav name, skip link, FAQ links) is fixed here, with no AI
    const codeNote = fixed.fixed.length ? [`Fixed by code, no AI: ${fixed.fixed.length} small repairs (nav names, skip links, FAQ links).`] : [];
    return json({ files: fixed.files, notes: [...kitNotes, ...done.notes, ...bound.notes, ...codeNote] });
  }
  catch (e) { return fail((e as Error).message, 502); }
}, { superOnly: true });
