// Measures the design of the library's references in a real browser and saves it to data/ref-profiles.json, so the taste matcher picks by the real design.
// Run: npx tsx scripts/profile-refs.ts [--kind Church] [--limit 60] [--redo] [--jobs 3]
import { allRefs } from "../src/lib/framerrefs";
import { groupsFor } from "../src/lib/tastematch";
import { loadProfiles, saveProfile, scanProfile } from "../src/lib/refprofile";

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const kind = arg("--kind") ?? ""; const limit = Number(arg("--limit") ?? 100000); const jobs = Math.max(1, Math.min(6, Number(arg("--jobs") ?? 3))); const redo = process.argv.includes("--redo");
(async () => {
  const groups = kind ? groupsFor(kind) : [];
  const have = loadProfiles();
  const todo = allRefs().filter((r) => !!r.preview && (!groups.length || groups.some((g) => r.categories.includes(g))) && (redo || !have[r.slug] || (!!have[r.slug].error && !have[r.slug].blocked))).slice(0, limit);
  console.log(`${todo.length} reference(s) to measure${kind ? ` for ${kind}` : ""}, ${jobs} at a time`);
  let next = 0, done = 0;
  const worker = async () => {
    while (next < todo.length) {
      const r = todo[next++];
      const p = await scanProfile(r.preview!).catch((e) => ({ error: (e as Error).message }) as never);
      saveProfile(r.slug, p); done++;
      console.log(`${done}/${todo.length} ${r.name.slice(0, 40)}: ${p.blocked ? "BLOCKED" : p.error ? "error: " + p.error.slice(0, 80) : `${p.dark ? "dark" : "light"} ground hue ${p.bgHue} sat ${p.bgSat}, accent ${p.accent}, ${p.serifHead ? "serif" : "sans"} headings (${p.headFont}, contrast ${p.headContrast}), ${p.sections} sections, hero ${p.fullHero ? "full" : ""}${p.splitHero ? " split" : ""}${p.centredHero ? " centred" : ""}, ${p.photos} photos, ${p.gradients} gradients, reveal ${p.revealCount}${p.smooth ? ", smooth" : ""}`}`);
    }
  };
  await Promise.all(Array.from({ length: jobs }, worker));
  process.exit(0);
})();
