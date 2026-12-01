import { z } from "zod";
import type { DraftFile } from "@/db/schema";
import { admin, fail, json } from "@/lib/http";
import { draftFields } from "@/lib/draftfields";
import { commitDraft } from "@/lib/drafthistory";
import { EFFECT_IDS, ENGINES, apply, catalogue, list, needsGsapDownload, readPresets, remove } from "@/lib/motionedit";
import { pickLibs, vendorLibs } from "@/lib/techcatalog";
import { loadDraft } from "@/lib/draftcache";
import { animateSite } from "@/lib/motionedit";

export const maxDuration = 60;
type Ctx = { params: Promise<{ id: string }> };
const find = loadDraft;   // cached: only a changed draft is read again from the database (lib/draftcache.ts)

/** The Animation panel: the effects that can be added, the ones already on the draft's pages, and the reference's motion (if any). */
export const GET = admin<Ctx>(async (_r, c) => {
  const cur = await find((await c.params).id); if (!cur) return fail("Not found", 404);
  const files = cur.files as DraftFile[];
  return json({ engines: ENGINES, catalogue: catalogue(files), applied: list(files), presets: readPresets(files) });
}, { superOnly: true });

const target = z.union([
  z.object({ path: z.array(z.number().int().min(0).max(5000)).min(1).max(40), tags: z.array(z.string().max(20)).min(1).max(40) }),
  z.object({ section: z.number().int().min(0).max(300) }),
]);
const options = z.object({
  duration: z.number().min(0).max(60000), delay: z.number().min(0).max(10000), easing: z.string().trim().max(80),
  trigger: z.enum(["load", "scroll", "hover", "loop"]), distance: z.number().min(0).max(3000), stagger: z.number().min(0).max(2000), once: z.boolean(),
}).partial();
const page = z.string().min(1).max(200);
const body = z.discriminatedUnion("op", [
  z.object({ op: z.literal("apply"), page, target, effect: z.enum(EFFECT_IDS), options: options.optional() }),
  z.object({ op: z.literal("apply-to-section-children"), page, target, effect: z.enum(EFFECT_IDS), options: options.optional() }),
  z.object({ op: z.literal("remove"), page, target }),
  z.object({ op: z.literal("animate-site"), effect: z.enum(["slide-up", "fade", "zoom-in", "blur-in", "slide-left", "slide-right"]).default("slide-up") }),
]);


/** Adds or removes one animation. Each change is one step in the draft's History, so Undo takes it back. */
export const POST = admin<Ctx>(async (req, c) => {
  const cur = await find((await c.params).id); if (!cur) return fail("Not found", 404);
  const d = body.parse(await req.json());
  let files = cur.files as DraftFile[]; let note = "";
  if (d.op === "animate-site") {
    const r = animateSite(files, d.effect);
    if (!r.count) return fail("Every section already has an animation.", 422);
    await commitDraft(cur, r.files, `Animated the whole site (${r.count} sections)`);
    return json({ ok: true, files: r.files, textFields: draftFields(r.files), applied: list(r.files), count: r.count });
  }
  if (d.op === "remove") {
    const r = remove(files, d.page, d.target); if (!r.ok) return fail(r.error, 422);
    await commitDraft(cur, r.files, r.label);
    return json({ ok: true, files: r.files, textFields: draftFields(r.files), applied: list(r.files) });
  }
  if (needsGsapDownload(files, d.page, d.effect)) {   // GSAP is downloaded once into the draft (js/vendor), so the site loads no outside script
    const v = await vendorLibs(pickLibs(["gsap", "scrolltrigger"]));
    if (v.files.length === 2) files = [...files.filter((f) => !v.files.some((x) => x.path === f.path)), ...v.files];
    else note = "GSAP could not be downloaded right now, so a simpler built-in version of this effect runs instead. Apply it again later to use GSAP.";
  }
  const r = apply(files, d.page, d.target, d.effect, d.options ?? {}, { children: d.op === "apply-to-section-children" });
  if (!r.ok) return fail(r.error, 422);
  await commitDraft(cur, r.files, r.label);
  return json({ ok: true, files: r.files, textFields: draftFields(r.files), applied: list(r.files), note });
}, { superOnly: true });
