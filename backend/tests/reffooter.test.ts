import { test } from "node:test";
import assert from "node:assert/strict";
import { footerLines, footerBlock, compareFooter, FOOTER_PROBE, type Footer } from "../src/lib/reffooter";
import { compareFacts } from "../src/lib/refframe";
import { gapChecks } from "../src/lib/refcompare";

const RICH: Footer = { h: 966, canvas: true, big: { px: 190, accent: true, wide: true }, panels: 9, groups: 3, form: true, icons: 6, badge: true, legal: true, dark: true };

test("a rich reference footer becomes instructions for _footer.html that name the kit's canvas and the huge name", () => {
  const t = footerLines(RICH).join("\n");
  assert.match(t, /^FOOTER MEASURED ON THE REFERENCE/); assert.match(t, /about 966px/); assert.match(t, /full closing band/);
  assert.match(t, /data-dust="bokeh"/); assert.match(t, /about 190px, roughly 13vw/); assert.match(t, /in the accent colour over the canvas/);
  assert.match(t, /9 boxes/); assert.match(t, /textPath/); assert.match(t, /prefers-reduced-motion/); assert.match(t, /only if the brief offers/);
  assert.deepEqual(footerLines(null), []); assert.deepEqual(footerLines({ h: 0 }), []);
  const plain = footerLines({ h: 220, groups: 4, legal: true }).join("\n");
  assert.doesNotMatch(plain, /closing band|data-dust|huge|boxes|badge/, "a plain footer stays plain");
});

test("the footer block is read back out of the facts, whatever comes before or after it", () => {
  const facts = ["LAYOUT ...", "- something else", ...footerLines(RICH), "OTHER BLOCK", "- other line"].join("\n");
  const b = footerBlock(facts);
  assert.match(b, /^FOOTER MEASURED/); assert.match(b, /- footer badge:/); assert.doesNotMatch(b, /OTHER BLOCK|other line|something else/);
  assert.equal(footerBlock("no footer here"), "");
});

test("a reference footer the build lacks is a low, report-only gap; a matching footer is none", () => {
  const ref = footerLines(RICH).join("\n");
  const mine = footerLines({ h: 240, groups: 4, legal: true }).join("\n");
  const g = compareFooter(ref, mine);
  assert.deepEqual(g.map((x) => x.id).sort(), ["compare-footer-badge", "compare-footer-canvas", "compare-footer-height", "compare-footer-name", "compare-footer-panels"]);
  assert.ok(g.every((x) => x.severity === "low")); assert.deepEqual(gapChecks(g as never), [], "not sent to the page fix step");
  assert.deepEqual(compareFooter(ref, ref), []);
  assert.ok(compareFacts(ref, mine).some((x) => x.id === "compare-footer-canvas"), "part of the facts comparison");
});

test("the footer probe in a real browser measures a bento footer with a canvas, a huge accent name and a turning badge", async (t) => {
  const { evalInSite } = await import("../src/lib/rendercheck");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>f</title><style>body{margin:0;background:#fff;font-family:sans-serif}@keyframes spin{to{transform:rotate(360deg)}}.badge{width:120px;height:120px;border-radius:50%;animation:spin 12s linear infinite}.p{background:#222;border-radius:16px;padding:20px;min-height:120px}</style></head><body>
<main><section style="height:1500px">Content</section></main>
<footer style="position:relative;background:#111;color:#eee;padding:40px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px">
<div class="p" style="grid-column:1/-1;position:relative;height:420px"><canvas width="1300" height="420" style="position:absolute;inset:0;width:100%;height:420px"></canvas><p aria-hidden="true" style="position:relative;font-size:190px;margin:0;color:#ff5a1f">Brand</p></div>
<div class="p"><ul><li><a href="a.html">A</a></li><li><a href="b.html">B</a></li><li><a href="c.html">C</a></li></ul></div>
<div class="p"><form><input type="email" aria-label="Email"></form></div>
<div class="p"><a href="#x"><svg width="20" height="20"></svg></a><a href="#y"><svg width="20" height="20"></svg></a><div class="badge"></div></div>
<p>&copy; 2026 Brand. Privacy</p></footer></body></html>`;
  const r = await evalInSite([{ path: "index.html", content: html }], FOOTER_PROBE, { width: 1440, height: 900, timeoutMs: 60_000 });
  if (!r.available) return t.skip("no Chrome or Edge on this machine");
  assert.ok(!r.error, r.error);
  const f = r.value as Footer;
  assert.ok(f && f.h > 600, `height measured (${f?.h})`); assert.equal(f.canvas, true); assert.equal(f.dark, true);
  assert.equal(f.big?.px, 190); assert.equal(f.big?.accent, true); assert.ok((f.panels ?? 0) >= 4, `panels (${f.panels})`);
  assert.equal(f.form, true); assert.equal(f.icons, 2); assert.equal(f.badge, true); assert.equal(f.legal, true); assert.ok((f.groups ?? 0) >= 1);
});
