import { test } from "node:test";
import assert from "node:assert/strict";
import { renderElement, ELEMENT_LIBRARY } from "../src/lib/elements";

const r = (t: string, v: string, p: Record<string, string>) => renderElement(t, v, p, new Set());
const ok = (x: ReturnType<typeof r>) => { assert.ok("html" in x, "error" in x ? x.error : ""); return (x as { html: string }).html; };

test("video gallery takes several links, rebuilds each embed, rejects other sites", () => {
  const urls = "https://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://vimeo.com/123456789\nhttps://www.instagram.com/reel/Cabcde12345/";
  for (const v of ["s01", "s02", "s03"]) { const h = ok(r("videos", v, { urls, title: "Watch" })); assert.equal((h.match(/<iframe/g) ?? []).length, 3); assert.ok(h.includes("youtube-nocookie.com/embed/dQw4w9WgXcQ") && h.includes("player.vimeo.com/video/123456789") && h.includes("instagram.com/reel/Cabcde12345/embed")); }
  const bad = r("videos", "s01", { urls: "https://evil.example/x.mp4" }); assert.ok("error" in bad);
  assert.ok("error" in r("videos", "s01", { urls: "" }));
});
test("map accepts an address or a Google Maps link only", () => {
  for (const v of ["p1", "p2"]) assert.ok(ok(r("map", v, { address: "12 Example Street, Austin", name: "Studio", phone: "+1 555 0100" })).includes("google.com/maps?q=12%20Example"));
  assert.ok(ok(r("map", "p3", { address: "Austin, Texas\nDallas, Texas" })).split("<iframe").length === 3);
  assert.ok(ok(r("map", "p1", { address: "https://www.google.com/maps/place/Eiffel+Tower/@48,2" })).includes("Eiffel%20Tower"));
  assert.ok("error" in r("map", "p1", { address: "https://evil.example/maps?q=x" }));
  assert.ok("error" in r("map", "p1", { address: "" }));
});
test("forms: valid recipient, labelled fields, no script, honest note; bad email refused", () => {
  for (const kind of ["contact", "newsletter", "demo", "booking", "quote"]) for (const v of ["f1", "f2", "f3"]) {
    const h = ok(r("form", v, { kind, to: "hello@example.com" }));
    assert.ok(h.includes('action="mailto:hello@example.com') && /<label for=/.test(h) && !/<script/i.test(h) && h.includes("email app"));
  }
  assert.ok("error" in r("form", "f1", { kind: "contact", to: "not-an-email" }));
  assert.ok(!ok(r("form", "f1", { kind: "contact", to: "a@b.co", title: "<img onerror=x>" })).includes("<img"));
});
test("every element variant is listed with a name and a description", () => {
  for (const t of ELEMENT_LIBRARY) for (const v of t.variants) assert.ok(v.name && v.description.length > 8, `${t.key}/${v.id}`);
});
