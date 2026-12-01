// Run: npx tsx scripts/check-sections.ts [--json out.json]
// Opens every section design in the library in a real browser at phone, tablet and desktop widths and reports the ones that break:
// the page scrolls sideways, a part sticks out past the screen edge, or words spill out of their box.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SECTION_LIBRARY } from "../src/lib/sections";
import { openBrowser } from "../src/lib/rendercheck";

const WIDTHS = [375, 768, 1280];
const ROOT = ":root{--primary:#1f6f5c;--secondary:#2b2523;--accent:#e8692a;--background:#ffffff;--surface:#f4f4f2;--text:#141414;--muted:#5f6368;--border:#e3e3e3}body{margin:0;font-family:system-ui,sans-serif}img{max-width:100%}";
const PROBE = `(() => {
  const W = innerWidth, out = [];
  const name = (e) => e.tagName.toLowerCase() + (e.getAttribute("style") ? "[" + e.getAttribute("style").slice(0, 70) + "]" : "");
  const clipped = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o !== "visible") return true; } return false; };
  if (document.documentElement.scrollWidth > W + 1) out.push("page scrolls sideways (" + document.documentElement.scrollWidth + "px wide)");
  for (const e of document.body.querySelectorAll("*")) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.right < -500) continue;   // far off-screen on purpose (a "skip to content" link)
    if ((r.right > W + 2 || r.left < -2) && !clipped(e)) { out.push("sticks out: " + name(e) + " (" + Math.round(r.left) + "→" + Math.round(r.right) + ")"); if (out.length > 6) break; }
    const cs = getComputedStyle(e);
    if (cs.overflowX === "visible" && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && /\\S/.test(e.textContent || "") && e.children.length === 0) { out.push("words spill out: " + name(e)); if (out.length > 6) break; }
  }
  return [...new Set(out)];
})()`;

(async () => {
  const dir = await mkdtemp(join(tmpdir(), "sections-check-"));
  const b = await openBrowser(join(dir, "profile")); if (!b) { console.log("No Chrome or Edge found."); process.exit(1); }
  const bad: { type: string; id: string; name: string; width: number; problems: string[] }[] = [];
  let n = 0;
  try {
    for (const t of SECTION_LIBRARY) for (const v of t.variants) {
      n++;
      const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${ROOT}</style></head><body>${v.html}</body></html>`;
      const f = join(dir, "s.html"); await writeFile(f, html);
      for (const w of WIDTHS) {
        await b.cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 }, b.sessionId);
        const loaded = new Promise<void>((r) => { const off = b.cdp.on("Page.loadEventFired", () => { off(); r(); }); setTimeout(() => { off(); r(); }, 5000); });
        await b.cdp.send("Page.navigate", { url: "file:///" + f.replace(/\\/g, "/") }, b.sessionId); await loaded;
        const res = await b.cdp.send("Runtime.evaluate", { expression: PROBE, returnByValue: true }, b.sessionId) as { result?: { value?: string[] } };
        const p = res.result?.value ?? [];
        if (p.length) bad.push({ type: t.key, id: v.id, name: v.name, width: w, problems: p });
      }
    }
  } finally { await b.close(); await rm(dir, { recursive: true, force: true }).catch(() => {}); }
  const designs = new Set(bad.map((x) => `${x.type}/${x.id}`));
  console.log(`${n} designs checked at ${WIDTHS.join(", ")} px: ${designs.size} break somewhere.`);
  for (const x of bad) console.log(`- ${x.type}/${x.id} "${x.name}" at ${x.width}px: ${x.problems.slice(0, 3).join(" | ")}`);
  const j = process.argv.indexOf("--json"); if (j > 0) await writeFile(process.argv[j + 1], JSON.stringify(bad, null, 1));
  process.exit(0);
})();
