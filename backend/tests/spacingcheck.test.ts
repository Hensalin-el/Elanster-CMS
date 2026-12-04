import { test } from "node:test";
import assert from "node:assert/strict";
import { compareSpacing, spacingIssues, SPACING_PROBE, BAND_LIMIT, type Spacing } from "../src/lib/spacingcheck";
import { refKeeps } from "../src/lib/freshbuild";

// measured on the LeadMint build and on the Tessel reference (desktop 1440)
const tessel: Spacing = { h: 11718, bands: [[6557, 139, "span", "svg"], [3576, 125, "div", "svg"], [10617, 125, "div.bb", "svg"]], cols: [] };
const leadmint: Spacing = { h: 11164, bands: [[939, 303, "li", "span"], [4515, 290, "p.mono", "p"], [56, 289, "a.btn", "span"], [10079, 232, "p", "div.blockgrid"]], cols: [["div.sec-head", 1, 2, 32], ["div.sec-head", 1, 2, 32], ["div.wrap", 1, 2, 30]] };

test("bands emptier than the reference and grid columns the reference does not leave empty are gaps", () => {
  const g = compareSpacing(tessel, leadmint);
  const band = g.find((x) => x.id === "compare-space-band")!; assert.ok(band); assert.match(band.mine, /303px at 939px/); assert.match(band.fix, /doubled padding/);
  const col = g.find((x) => x.id === "compare-space-column")!; assert.ok(col); assert.match(col.mine, /column 1 of 2 in div\.sec-head/);
  assert.deepEqual(compareSpacing(tessel, tessel), [], "as spacious as the reference is fine");
  assert.deepEqual(compareSpacing(leadmint, leadmint), [], "a reference with big bands allows big bands");
  assert.deepEqual(compareSpacing(undefined, leadmint), []);
});

test("without a reference, fixed limits: a band over the limit and every empty column are reported", () => {
  const t = spacingIssues(leadmint, "index.html");
  assert.equal(t.filter((x) => /empty space/.test(x)).length, 1, `only the band over ${BAND_LIMIT}px`);
  assert.equal(t.filter((x) => /is empty/.test(x)).length, 3);
  assert.deepEqual(spacingIssues(tessel), []);
});

test("a reference that labels its headings keeps the label check off, so labels are not removed into empty columns", () => {
  assert.ok(refKeeps("A second, monospace or uppercase label style is used for Martian Mono 11px uppercase")!.test("slop-pills"));
  assert.ok(refKeeps("glow and grain")!.test("slop-glow")); assert.ok(!refKeeps("glow")!.test("slop-pills"));
  assert.equal(refKeeps("plain"), undefined);
});

test("the probe is plain ES5 that only reads the page", () => {
  assert.ok(!/innerHTML|eval\(|=>|\blet\b|\bconst\b|textContent\s*=|setAttribute/.test(SPACING_PROBE));
});

test("a heading alone in the right column and dash figures are high gaps against a reference without them", () => {
  const mine: Spacing = { ...leadmint, alone: [["div.sec-head", 1, 2, 1502], ["div.sec-head", 1, 2, 3236]], dash: 5 };
  const g = compareSpacing(tessel, mine);
  const h = g.find((x) => x.id === "compare-space-heading")!; assert.equal(h.severity, "high"); assert.match(h.fix, /grid-row:1/);
  assert.equal(g.find((x) => x.id === "compare-space-dash")!.severity, "high");
  const t = spacingIssues(mine, "index.html").join("\n"); assert.match(t, /sits alone/); assert.match(t, /5 big figure\(s\) show "—"/);
});
