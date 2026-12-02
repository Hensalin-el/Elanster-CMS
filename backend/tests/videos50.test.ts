import { test } from "node:test";
import assert from "node:assert/strict";
import { renderElement, ELEMENT_LIBRARY, elementMeta } from "../src/lib/elements";

const r = (t: string, v: string, p: Record<string, string>) => renderElement(t, v, p, new Set());
const ok = (x: ReturnType<typeof r>) => { assert.ok("html" in x, "error" in x ? x.error : ""); return (x as { html: string }).html; };
const URLS = "https://www.youtube.com/watch?v=dQw4w9WgXcQ | Behind the scenes\nhttps://www.instagram.com/reel/Cabcde12345/ | Our reel\nhttps://www.tiktok.com/@name/video/7234567890123456789\nhttps://vimeo.com/123456789";

test("video and reels gallery has 50 styles, each plays all four kinds in real players, no script", () => {
  const t = ELEMENT_LIBRARY.find((x) => x.key === "videos")!; assert.ok(t.variants.length >= 50, String(t.variants.length));
  assert.equal(new Set(t.variants.map((v) => v.id)).size, t.variants.length); assert.equal(new Set(t.variants.map((v) => v.name)).size, t.variants.length);
  for (const v of t.variants) {
    const h = ok(r("videos", v.id, { urls: URLS, title: "Watch" }));
    assert.ok(!/<script/i.test(h), v.id); assert.ok(h.includes("youtube-nocookie.com/embed/dQw4w9WgXcQ") && h.includes("instagram.com/reel/Cabcde12345/embed") && h.includes("tiktok.com/embed/v2/7234567890123456789") && h.includes("player.vimeo.com/video/123456789"), v.id);
    assert.ok(h.includes("<iframe"), v.id);
  }
});
test("video styles: other sites are refused, captions are escaped, ticker pauses and respects reduced motion", () => {
  assert.ok("error" in r("videos", "s01", { urls: "https://evil.example/x.mp4" })); assert.ok("error" in r("videos", "s01", { urls: "" }));
  assert.ok(!ok(r("videos", "s02", { urls: "https://youtu.be/dQw4w9WgXcQ | <img onerror=x>" })).includes("<img onerror"));
  const ticker = ok(r("videos", "s16", { urls: URLS })); assert.ok(ticker.includes("animation-play-state:paused") && ticker.includes("prefers-reduced-motion"));
});
test("the picker draws every video style with poster pictures, never with live players", () => {
  const m = elementMeta().find((e) => e.key === "videos")!;
  assert.ok(m.variants.every((v) => v.html && !v.html.includes("<iframe") && v.html.includes("i.ytimg.com/vi/")));
});
test("forms: picture styles carry a placeholder frame the editor fills with a photo", () => {
  for (const v of ["f7", "f8", "f9", "f10", "f11"]) assert.ok(ok(r("form", v, { kind: "contact", to: "a@b.co" })).includes('role="img" aria-label="Placeholder'), v);
});
