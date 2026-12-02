import { test } from "node:test";
import assert from "node:assert/strict";
import { artFrames, artSvg, siteAccent } from "../src/lib/sitephotos";
import { SECTION_LIBRARY } from "../src/lib/sections";

const html = '<div role="img" aria-label="Placeholder portrait" style="aspect-ratio:1"></div><div role="img" aria-label="Picture" style="background:url(\'a.jpg\')"></div><div role="img" aria-label="Placeholder wide" style="aspect-ratio:2"></div>';

test("drawn pictures fill only empty frames, each with its own file", () => {
  const saved: string[] = [];
  const out = artFrames(html, "#112233", (svg, n) => { saved.push(svg); return `images/art-${n + 1}.svg`; });
  assert.equal(saved.length, 2);
  assert.ok(out.includes("url('images/art-1.svg')") && out.includes("url('images/art-2.svg')") && out.includes("url('a.jpg')"));
  assert.ok(out.includes("(replace with a description)"));
});
test("four different drawings in the site colour with no words", () => {
  const set = new Set([0, 1, 2, 3].map((n) => artSvg(n, "#ff0000")));
  assert.equal(set.size, 4);
  for (const s of set) { assert.ok(s.includes("#ff0000")); assert.ok(!/<text/.test(s)); assert.ok(s.startsWith("<svg")); }
});
test("accent comes from the site's css, else a default", () => {
  assert.equal(siteAccent([{ path: "css/style.css", content: ":root{--accent:#10b981}" }]), "#10b981");
  assert.equal(siteAccent([]), "#2563eb");
});
test("the library has empty frames and they all get filled", () => {
  let empty = 0, left = 0;
  for (const t of SECTION_LIBRARY) for (const v of t.variants) { empty += (v.html.match(/<div role="img"[^>]*><\/div>/g) ?? []).length; left += (artFrames(v.html, "#2563eb", () => "x.svg").match(/<div role="img"(?![^>]*url\()[^>]*><\/div>/g) ?? []).length; }
  console.log("empty frames in the library:", empty, "left empty after:", left);
  assert.ok(empty > 0); assert.equal(left, 0);
});
