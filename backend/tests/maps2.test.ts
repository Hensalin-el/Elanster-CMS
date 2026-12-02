import { test } from "node:test";
import assert from "node:assert/strict";
import { renderElement, elementMeta } from "../src/lib/elements";

test("map has six styles and each renders", () => {
  for (const id of ["p1", "p2", "p3", "p4", "p5", "p6"]) {
    const r = renderElement("map", id, { name: "Studio", address: "12 Example Street, Austin, Texas", hours: "9 to 5" }, new Set());
    assert.ok("html" in r, id + ("error" in r ? r.error : ""));
    assert.match((r as { html: string }).html, /<iframe/);
  }
});
test("pickers draw maps and players without live frames", () => {
  const all = elementMeta();
  const list = (all as { key: string; variants: { id: string; html?: string }[] }[]);
  const map = list.find((t) => t.key === "map")!;
  assert.equal(map.variants.length, 6);
  for (const v of map.variants) { assert.ok(v.html, v.id); assert.ok(!/<iframe/.test(v.html!), v.id); }
  const yt = list.find((t) => t.key === "youtube")!;
  assert.ok(yt.variants.some((v) => v.id === "m4"));
  for (const v of yt.variants) assert.ok(v.html && !/<iframe/.test(v.html), v.id);
});
test("reels gallery has 100 styles and youtube gallery 200, all different and all render", () => {
  const list = elementMeta() as { key: string; variants: { id: string; html?: string }[] }[];
  const reels = list.find((t) => t.key === "reels")!, yt = list.find((t) => t.key === "ytgallery")!;
  assert.equal(reels.variants.length, 100); assert.equal(yt.variants.length, 200);
  assert.equal(new Set(reels.variants.map((v) => v.id)).size, 100);
  for (const v of [...reels.variants, ...yt.variants]) assert.ok(v.html && !/<iframe/.test(v.html), v.id);
  const real = renderElement("reels", "r001", { urls: "https://www.instagram.com/reel/Cabcde12345/" }, new Set());
  assert.ok("html" in real && /<iframe/.test((real as { html: string }).html));
  const bad = renderElement("reels", "r001", { urls: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }, new Set());
  assert.ok("error" in bad);
  const badYt = renderElement("ytgallery", "y200", { urls: "https://www.instagram.com/reel/Cabcde12345/" }, new Set());
  assert.ok("error" in badYt);
});
