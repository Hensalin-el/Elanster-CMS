/* Runs the final check on a built site folder, optionally against a live reference. Usage: npx tsx bench/qacheck.ts <folder> [reference url] */
import { mkdtempSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { tmpdir } from "node:os";
import { finalQA } from "../src/lib/finalqa";
import { openBrowser } from "../src/lib/rendercheck";
import { readBlueprint } from "../src/lib/refblueprint";

const dir = process.argv[2] ?? "bench/out/accrue-datavicloud"; const refUrl = process.argv[3];
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dir).map((p) => {
  const rel = relative(dir, p).split(sep).join("/"); const bin = /\.(png|jpe?g|webp|gif|ico|woff2?)$/i.test(p);
  return { path: rel, content: bin ? readFileSync(p).toString("base64") : readFileSync(p, "utf8"), ...(bin ? { b64: true } : {}) };
});
(async () => {
  const t = Date.now(); let ref;
  if (refUrl) { const b = await openBrowser(mkdtempSync(join(tmpdir(), "qa-ref-")), true); if (b) { ref = (await readBlueprint(b, refUrl)).bp; await b.close(); } }
  const r = await finalQA(files as never, { ref });
  console.log(r.text); console.log(`(${Math.round((Date.now() - t) / 1000)} s)`);
})();
