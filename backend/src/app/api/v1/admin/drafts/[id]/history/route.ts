import { z } from "zod";
import { admin, fail, json } from "@/lib/http";
import { draftFields } from "@/lib/draftfields";
import { listHistory, moveTo } from "@/lib/drafthistory";
import { loadDraft } from "@/lib/draftcache";

type Ctx = { params: Promise<{ id: string }> };
const find = loadDraft;   // cached: only a changed draft is read again from the database (lib/draftcache.ts)

/** The draft's saved versions (newest last) and where it is now. */
export const GET = admin<Ctx>(async (_r, c) => {
  const cur = await find((await c.params).id); if (!cur) return fail("Not found", 404);
  return json(await listHistory(cur));
}, { superOnly: true });

const body = z.union([z.object({ action: z.enum(["undo", "redo"]) }), z.object({ action: z.literal("restore"), seq: z.number().int().min(1) })]);
/** Undo, redo, or restore one saved version. Nothing is deleted by moving around: every listed version stays restorable. */
export const POST = admin<Ctx>(async (req, c) => {
  const cur = await find((await c.params).id); if (!cur) return fail("Not found", 404);
  const d = body.parse(await req.json());
  const r = await moveTo(cur, d.action, d.action === "restore" ? d.seq : undefined);
  if ("error" in r) return fail(r.error, 422);
  const after = { ...cur, files: r.files, historySeq: r.seq };
  return json({ ok: true, files: r.files, textFields: draftFields(r.files), history: await listHistory(after) });
}, { superOnly: true });
