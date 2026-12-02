import { test } from "node:test";
import assert from "node:assert/strict";
import { ICONS_MORE } from "../src/lib/iconlib";
import { renderElement } from "../src/lib/elements";

test("the free icon libraries are many, safe and named by library", () => {
  const names = Object.keys(ICONS_MORE);
  assert.ok(names.length > 2000);
  for (const lib of ["lucide-", "hero-", "tabler-"]) assert.ok(names.filter((n) => n.startsWith(lib)).length > 300, lib);
  for (const [n, svg] of Object.entries(ICONS_MORE)) {
    assert.match(n, /^[a-z0-9-]+$/);
    assert.ok(!/<script|\son\w+=|javascript:|href=|<style|<image/i.test(svg), n);
    assert.match(svg, /^<g transform="scale\(2\)" stroke-width="1.25">(<(path|circle|line|polyline|polygon|rect|ellipse)\b[^<>]*\/>)+<\/g>$/, n);
  }
});
test("the icon element draws a library icon", () => {
  const r = renderElement("icon", "i1", { icon: "lucide-coffee", label: "Coffee", size: "medium" }, new Set());
  assert.ok("html" in r, "error" in r ? r.error : "");
  assert.match((r as { html: string }).html, /scale\(2\)/);
});
