// Final compare: the built draft against its reference, measured the same way in a real browser. Lists what is missing or different, section by section.
// Run: npx tsx --env-file=.env.local scripts/compare-draft.ts <draft id> <reference url>
import { eq } from "drizzle-orm";
import { db, schema } from "../src/db";
import { hydrateFiles } from "../src/lib/drafthistory";
import { scanReference } from "../src/lib/refscan";
import { compareScans } from "../src/lib/refcompare";
import { compareFacts } from "../src/lib/refframe";
import { withServedSite } from "../src/lib/rendercheck";
import type { VersionFile } from "../src/db/schema";

const [id, refUrl] = process.argv.slice(2);
const pick = (facts: string, re: RegExp) => facts.split("\n").filter((l) => re.test(l));
(async () => {
  const [d] = await db.select().from(schema.siteDrafts).where(eq(schema.siteDrafts.id, id));
  if (!d) { console.error("no such draft"); process.exit(1); }
  const files = (await hydrateFiles(d.id, d.files as VersionFile[])) as VersionFile[];
  const ref = await scanReference(refUrl, { maxShots: 2, stops: 7 });
  const mine = await withServedSite(files, (base, home) => scanReference(`${base}/${home}`, { allowLocal: true, maxShots: 2, stops: 7 }));
  if (!ref.scan || !mine.scan) { console.error("a scan failed", ref.error, mine.error); process.exit(1); }
  const secs = (s: string) => (s.match(/SECTIONS measured[^:]*:\s*(.*)/)?.[1] ?? "").split(/;\s*\d+\.\s/).length;
  console.log(`# Compare: draft ${id} vs ${refUrl}\n`);
  console.log(`Sections: reference ${secs(ref.facts)}, built ${secs(mine.facts)}`);
  const gaps = compareScans(ref.scan, mine.scan, ref.motionRows ?? [], mine.motionRows ?? [], { refPreloader: ref.preloader, minePreloader: mine.preloader }).concat(compareFacts(ref.facts, mine.facts, files.filter((x) => !x.b64 && /\.html?$/i.test(x.path)).map((x) => x.content).join(String.fromCharCode(10))));
  console.log(`\nGaps (${gaps.length}):`);
  for (const g of gaps) console.log(`- [${g.severity}] ${g.what}: reference ${g.ref}; built ${g.mine}. Fix: ${g.fix}`);
  const lines = (f: string) => pick(f, /^- (vertical rails|\d+ thin vertical|horizontal hairlines|a repeating)|^- \w+: the reference has/);
  const rf = lines(ref.facts), mf = lines(mine.facts);
  console.log(`\nFrame lines and components on the reference (${rf.length}) vs on the build (${mf.length}):`);
  for (const l of rf) console.log("  ref:  " + l.slice(0, 200));
  for (const l of mf) console.log("  built:" + l.slice(0, 200));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
