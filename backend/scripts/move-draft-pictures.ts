/* One-time move: drafts saved before every writer used saveDraftFiles still carry their pictures inside the row (site_drafts.files, base64).
   This moves each picture to site_draft_blobs once (by hash) and leaves a reference in the row, the same way the editor already saves.
   Nothing changes for the person: the editor, preview, publishing and History put the pictures back when they read a draft.

   npm run drafts:move-pictures              lists the drafts and their size, changes nothing
   npm run drafts:move-pictures -- --go      moves the pictures, one draft at a time
   add --skip <draftId> to leave one out (a build that is still running) */
import { and, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { DraftFile, VersionFile } from "@/db/schema";
import { hydrateFiles, saveDraftFiles } from "@/lib/drafthistory";

const D = schema.siteDrafts;
const go = process.argv.includes("--go");
const skip = new Set(process.argv.flatMap((a, i, all) => (a === "--skip" && all[i + 1] ? [all[i + 1]] : [])));
const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

(async () => {
  // sizes first, without reading the files themselves
  // pg_column_size is the stored size and reads no file content; a row over 300 KB almost certainly still holds pictures (pages alone are smaller)
  const list = await db.select({ id: D.id, name: D.name, bytes: sql<number>`pg_column_size(${D.files})` }).from(D).where(isNull(D.deletedAt));
  const todo = list.filter((d) => Number(d.bytes) > 300_000 && !skip.has(d.id)).sort((a, b) => Number(a.bytes) - Number(b.bytes));
  console.log(`${list.length} drafts; ${todo.length} are big enough to still keep pictures inside the row (${mb(todo.reduce((n, d) => n + Number(d.bytes), 0))} stored).`);
  for (const d of todo) console.log(`  ${d.id}  ${mb(Number(d.bytes)).padStart(8)}  ${d.name}`);
  if (!go) { console.log("\nNothing changed. Add --go to move the pictures."); setTimeout(() => process.exit(0), 300); return; }

  let saved = 0;
  for (const d of todo) {
    try {
      const [row] = await db.select({ files: D.files, updatedAt: D.updatedAt }).from(D).where(and(eq(D.id, d.id), isNull(D.deletedAt)));
      if (!row) continue;
      if (!(row.files as VersionFile[]).some((f) => f.b64 && !f.hash && f.content)) { console.log(`ok     ${d.name}: already moved`); continue; }
      const files: DraftFile[] = await hydrateFiles(d.id, row.files as VersionFile[]);
      await saveDraftFiles(d.id, files, { updatedAt: row.updatedAt });   // the draft keeps its own "last changed" time
      const [after] = await db.select({ bytes: sql<number>`pg_column_size(${D.files})` }).from(D).where(eq(D.id, d.id));
      saved += Number(d.bytes) - Number(after.bytes);
      console.log(`moved  ${d.name}: ${mb(Number(d.bytes))} -> ${mb(Number(after.bytes))}`);
    } catch (e) { const c = (e as { cause?: { message?: string } }).cause; console.log(`FAILED ${d.name}: ${(c?.message ?? (e as Error).message).slice(0, 200)}`); }
  }
  console.log(`\nDone: the draft rows are ${mb(saved)} smaller.`);
  setTimeout(() => process.exit(0), 300);
})();
