import { test } from "node:test";
import assert from "node:assert/strict";
import { drawnArt, wantsDrawnArt } from "../src/lib/vectorart";

test("drawn art is original, safe SVG in the client's accent", () => {
  const a = drawnArt("#0d9488");
  assert.equal(a.length, 3);
  for (const f of a) {
    assert.ok(f.path.startsWith("images/art-") && f.path.endsWith(".svg"));
    assert.match(f.content, /^<svg [^>]*viewBox="/); assert.ok(f.content.includes("#0d9488"), `${f.path} uses the accent`);
    assert.ok(!/<script|\son\w+=|javascript:|href=|<image|<foreignObject/i.test(f.content), `${f.path} is plain shapes`);
    assert.ok(f.content.length < 60_000);
  }
  assert.ok(drawnArt("nonsense")[0].content.includes("#2563eb"), "falls back to a safe accent");
});

test("drawn art is offered to software and lead businesses, not to churches or restaurants", () => {
  assert.equal(wantsDrawnArt("Lead generation agency"), true);
  assert.equal(wantsDrawnArt("SaaS platform"), true);
  assert.equal(wantsDrawnArt("Church"), false);
  assert.equal(wantsDrawnArt("Restaurant", "cloud kitchen"), false);
});

import { drawnTiles } from "../src/lib/vectorart";
test("drawn tiles: eight different scenes on an isometric grid, in the accent, plain shapes", () => {
  const t = drawnTiles("#0d9488");
  assert.equal(t.length, 8);
  assert.equal(new Set(t.map((x) => x.content)).size, 8, "every tile is different");
  for (const f of t) { assert.match(f.path, /^images\/tile-\d\.svg$/); assert.ok(f.content.includes("#0d9488")); assert.ok(!/<script|\son\w+=|href=|<image/i.test(f.content)); assert.ok(f.content.length < 40_000); }
});
