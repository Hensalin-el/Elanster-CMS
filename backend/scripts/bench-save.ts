// Run: npx tsx --env-file=.env.local scripts/bench-save.ts <draft id>
// Times an editor save on a temporary copy of a draft (the copy is deleted at the end; the original is not touched).
import { eq, sql } from "drizzle-orm";
import { db, schema } from "../src/db";
import type { DraftFile } from "../src/db/schema";
import { commitDraft, moveTo } from "../src/lib/drafthistory";
import { loadDraft } from "../src/lib/draftcache";

const D = schema.siteDrafts;
const [id] = process.argv.slice(2);
const ms = (t: number) => `${((Date.now() - t) / 1000).toFixed(2)} s`;
(async () => {
  const src = await loadDraft(id); if (!src) throw new Error("Draft not found");
  const files = src.files as DraftFile[];
  const [copy] = await db.insert(D).values({ name: `bench copy of ${src.name}`, kind: src.kind, source: src.source as object, files }).returning({ id: D.id });
  try {
    for (let i = 1; i <= 3; i++) {
      const cur = (await loadDraft(copy.id))!;
      const next = (cur.files as DraftFile[]).map((f) => (f.path === "index.html" ? { ...f, content: f.content.replace("</body>", `<!-- bench ${i} --></body>`) } : f));
      let t = Date.now(); await commitDraft({ id: cur.id, files: cur.files as DraftFile[], historySeq: cur.historySeq }, next, `Bench ${i}`);
      const save = ms(t);
      t = Date.now(); const back = (await loadDraft(copy.id))!; const read = ms(t);
      const ok = (back.files as DraftFile[]).every((f, k) => f.content === next[k].content && f.path === next[k].path);
      const [{ bytes }] = await db.select({ bytes: sql<number>`pg_column_size(${D.files})` }).from(D).where(eq(D.id, copy.id));
      console.log(`save ${i}: ${save}   read back: ${read}   files intact: ${ok}   stored row: ${(bytes / 1024).toFixed(0)} KB`);
    }
    // Undo twice, then redo: the files must come back exactly, pictures included.
    const want = (s: number) => (s === 2 ? 1 : s);
    for (const action of ["undo", "undo", "redo"] as const) {
      const cur = (await loadDraft(copy.id))!; const t = Date.now();
      const r = await moveTo({ id: cur.id, files: cur.files as DraftFile[], historySeq: cur.historySeq }, action);
      if ("error" in r) throw new Error(r.error);
      const back = (await loadDraft(copy.id))!.files as DraftFile[];
      const pics = back.filter((f) => f.b64);
      const marks = (back.find((f) => f.path === "index.html")!.content.match(/<!-- bench \d -->/g) ?? []).length;
      console.log(`${action}: ${ms(t)}   at version ${r.seq} (${want(r.seq)})   bench marks in page: ${marks}   pictures: ${pics.length}, all with content: ${pics.every((f) => f.content.length > 0)}   same as original pictures: ${pics.every((f) => files.find((o) => o.path === f.path)?.content === f.content)}`);
    }
  } finally {
    await db.delete(D).where(eq(D.id, copy.id));
  }
  process.exit(0);
})();
