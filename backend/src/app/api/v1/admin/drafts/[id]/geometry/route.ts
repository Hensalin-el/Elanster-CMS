import { z } from "zod";
import type { DraftFile } from "@/db/schema";
import { admin, fail, json } from "@/lib/http";
import { draftFields } from "@/lib/draftfields";
import { commitDraft } from "@/lib/drafthistory";
import { locate, mergeStyleAttr } from "@/lib/elementstyle";
import { loadDraft } from "@/lib/draftcache";

type Ctx = { params: Promise<{ id: string }> };

/* An icon or vector resized or moved with the handles in the draft editor. The value is written as an inline style on that one element
   (width, height, and left/top for the move), checked here. The other element routes only allow a short list of properties without these,
   so this route has its own small list. It is one History step (steps made close together are merged), so Undo and Redo work as usual.
   Moves use left/top (with position:relative for an element in the normal flow) and never `transform`: the page's own motion
   (data-reveal, data-drift, data-parallax) owns transform and translate on the same element. */
const PX = (min: number, max: number) => (v: string) => /^\d{1,4}(\.\d)?px$/.test(v) && parseFloat(v) >= min && parseFloat(v) <= max;
const OFFSET = (v: string) => v === "auto" || (/^-?\d{1,4}(\.\d)?px$/.test(v) && Math.abs(parseFloat(v)) <= 5000);
const PROPS: Record<string, (v: string) => boolean> = {
  width: PX(8, 4000), height: PX(8, 4000),
  left: OFFSET, top: OFFSET, right: OFFSET, bottom: OFFSET,
  position: (v) => v === "relative" || v === "absolute",
};
const body = z.object({
  page: z.string().min(1).max(200),
  path: z.array(z.number().int().min(0).max(5000)).min(1).max(40),
  tags: z.array(z.string().max(20)).min(1).max(40),
  props: z.record(z.string().max(12), z.string().max(20)),
});

export const PUT = admin<Ctx>(async (req, c) => {
  const cur = await loadDraft((await c.params).id); if (!cur) return fail("Not found", 404);
  const d = body.parse(await req.json());
  const last = d.tags[d.tags.length - 1];
  if (last !== "svg" && last !== "img") return fail("Only an icon, a vector or a picture can be resized this way.", 422);
  const decls: Record<string, string> = {};
  for (const [k, v] of Object.entries(d.props)) { const ok = PROPS[k]; if (!ok || !ok(v.trim())) return fail(`Cannot set “${k}” to “${v.slice(0, 20)}”.`, 422); decls[k] = v.trim(); }
  if (!Object.keys(decls).length) return fail("Nothing to change.", 422);
  const files = cur.files as DraftFile[];
  const f = files.find((x) => x.path === d.page && !x.b64); if (!f) return fail("That page was not found.", 404);
  const l = locate(f.content, d.path, d.tags); if (!l) return fail("That part of the page could not be found any more. Click it again.", 422);
  const next = files.map((x) => (x === f ? { ...x, content: f.content.slice(0, l.start) + mergeStyleAttr(f.content.slice(l.start, l.openEnd + 1), decls) + f.content.slice(l.openEnd + 1) } : x));
  await commitDraft(cur, next, "Resized or moved a vector", { coalesce: true });
  return json({ ok: true, files: next, textFields: draftFields(next) });
}, { superOnly: true });
