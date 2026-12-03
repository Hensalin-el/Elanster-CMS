// Run: npx tsx --env-file=.env.local scripts/check-draft.ts <draft id> <folder>   (exports the draft and runs the site check and the real-browser check)
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { eq } from "drizzle-orm";
import { db, schema } from "../src/db";
import { probeSite } from "../src/lib/sitecheck";
import { renderCheck } from "../src/lib/rendercheck";
import { motionTest } from "../src/lib/motiontest";
import type { VersionFile } from "../src/db/schema";
import { hydrateFiles } from "../src/lib/drafthistory";

// Exports a draft to a folder and runs the CMS's own checks on it: the site check (files, links, content, brand, sections) and the real-browser check.
const [id, out] = process.argv.slice(2);
(async () => {
  const [d] = await db.select().from(schema.siteDrafts).where(eq(schema.siteDrafts.id, id));
  const files = await hydrateFiles(d.id, d.files as VersionFile[]); const brief = (d.source as { brief?: object }).brief as Parameters<typeof probeSite>[1];
  for (const f of files) { const p = join(out, f.path); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, f.b64 ? Buffer.from(f.content, "base64") : f.content); }
  const site = probeSite(files, brief);
  const bad = site.filter((c) => c.status !== "ok");
  console.log(`SITE CHECK: ${site.length} checks, ${bad.length} not ok`);
  for (const c of bad) console.log(" ", c.status, c.id, "-", (c.detail ?? c.label ?? "").toString().slice(0, 260));
  const r = await renderCheck(files);
  const rbad = r.checks.filter((c) => c.status !== "ok");
  console.log(`BROWSER CHECK: ${r.checks.length} checks, ${rbad.length} not ok`);
  for (const c of rbad) console.log(" ", c.status, c.id, "-", (c.detail ?? "").slice(0, 260));
  const mt = await motionTest(files);
  console.log(`MOTION TEST: ${mt.available ? mt.checks.length + " checks, " + mt.checks.filter((c) => c.status !== "ok").length + " not ok" : "no browser"}`);
  for (const c of mt.checks) console.log(" ", c.status, c.id, "-", c.detail.slice(0, 300));
  for (const f of files.filter((x) => x.path.endsWith(".html"))) console.log(`  ${f.path}: ${(f.content.match(/<section\b/g) ?? []).length} sections, ${(f.content.match(/<h1\b/g) ?? []).length} h1, ${(f.content.match(/href="#"/g) ?? []).length} empty links`);
  process.exit(0);
})();
