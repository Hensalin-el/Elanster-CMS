import { z } from "zod";
import type { DraftFile } from "@/db/schema";
import { admin, fail, json } from "@/lib/http";
import { draftFields } from "@/lib/draftfields";
import { commitDraft } from "@/lib/drafthistory";
import { replaceImage, replaceSvg, uploadSchema } from "@/lib/draftassets";
import { loadDraft } from "@/lib/draftcache";

type Ctx = { params: Promise<{ id: string }> };
const find = loadDraft;   // cached: only a changed draft is read again from the database (lib/draftcache.ts)

const body = z.union([
  z.object({ kind: z.literal("image"), from: z.string().min(1).max(600), file: uploadSchema }),
  z.object({ kind: z.literal("svg"), page: z.string().min(1).max(120), index: z.number().int().min(0).max(5000), svg: z.string().min(10).max(260_000) }),
]);

/** Click-to-edit in the draft preview: replace a picture (wherever the site uses it, HTML, CSS or JS) or one inline
    vector, straight in the draft's own files. No AI is called, so this is instant and free. */
export const PUT = admin<Ctx>(async (req, c) => {
  const cur = await find((await c.params).id); if (!cur) return fail("Not found", 404);
  const d = body.parse(await req.json());
  const files = cur.files as DraftFile[];
  const r = d.kind === "image" ? replaceImage(files, d.from, d.file) : replaceSvg(files, d.page, d.index, d.svg);
  if (!r.ok) return fail(r.error, 422);
  const total = r.files.reduce((n, f) => n + f.content.length, 0);
  if (total > 40_000_000) return fail("The website would be too large with this picture. Use a smaller file.", 422);
  await commitDraft(cur, r.files, d.kind === "image" ? "Replaced a picture" : "Replaced a vector");
  return json({ ok: true, files: r.files, textFields: draftFields(r.files) });
}, { superOnly: true });
