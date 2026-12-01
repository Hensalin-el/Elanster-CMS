import { test } from "node:test";
import assert from "node:assert/strict";
import type { DraftFile } from "../src/db/schema";
import { siteColours, swapColour } from "../src/lib/recolor";

const files = [
  { path: "css/style.css", content: ":root{--token-a:rgb(173, 0, 0)}h1{color:#AD0000}.b{background:rgba(173,0,0,.5)}.c{color:#fff}" },
  { path: "index.html", content: `<html><head><style>.x{border-color:#ad0000}</style></head><body><p style="color:#ad0000">#ad0000 is our red</p><svg><path fill="#ad0000"/></svg></body></html>` },
  { path: "images/a.png", content: "xx", b64: true },
] as DraftFile[];

test("lists the colours a copied site really paints with, and swaps one everywhere it is written", () => {
  const list = siteColours(files); assert.equal(list[0].hex, "#ad0000"); assert.ok(list[0].count >= 6);
  const r = swapColour(files, "#ad0000", "#1d4ed8"); assert.ok(r.ok);
  if (!r.ok) return;
  const css = r.files[0].content, html = r.files[1].content;
  assert.match(css, /rgb\(29, 78, 216\)/); assert.match(css, /h1\{color:#1d4ed8\}/); assert.match(css, /rgba\(29, 78, 216, \.5\)/); assert.match(css, /#fff/);
  assert.match(html, /border-color:#1d4ed8/); assert.match(html, /style="color:#1d4ed8"/); assert.match(html, /fill="#1d4ed8"/);
  assert.match(html, />#ad0000 is our red</, "text on the page is never touched");
  assert.equal(r.changed, 6);
  assert.ok(!swapColour(files, "#123456", "#000000").ok);
});
