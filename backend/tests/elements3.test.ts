import { test } from "node:test";
import assert from "node:assert/strict";
import { renderElement, ELEMENT_LIBRARY } from "../src/lib/elements";

const r = (t: string, v: string, p: Record<string, string>) => renderElement(t, v, p, new Set());
const ok = (x: ReturnType<typeof r>) => { assert.ok("html" in x, "error" in x ? x.error : ""); return (x as { html: string }).html; };
const POSTS = "https://www.instagram.com/reel/Cabcde12345/ | Behind the scenes\nhttps://www.tiktok.com/@name/video/7234567890123456789\nhttps://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://www.facebook.com/page/posts/123 | Our opening\nhttps://x.com/name/status/123";

test("social feed: every style renders, embeds are rebuilt, other networks become link cards, no script", () => {
  const t = ELEMENT_LIBRARY.find((x) => x.key === "feed")!; assert.ok(t.variants.length >= 8);
  for (const v of t.variants) {
    const h = ok(r("feed", v.id, { urls: POSTS, title: "Follow us", profile: "https://instagram.com/me" }));
    assert.ok(!/<script/i.test(h), v.id); assert.ok(!h.includes("evil"), v.id);
    assert.ok(h.includes("facebook.com/page/posts/123"), v.id);
    if (["fd1", "fd4", "fd5", "fd8"].includes(v.id)) assert.ok(h.includes("instagram.com/reel/Cabcde12345/embed") && h.includes("youtube-nocookie.com/embed/dQw4w9WgXcQ") && h.includes("tiktok.com/embed/v2/7234567890123456789"), v.id);
  }
});
test("social feed: ticker pauses on hover, respects reduced motion, duplicate set hidden from screen readers", () => {
  const h = ok(r("feed", "fd2", { urls: POSTS }));
  assert.ok(h.includes("animation-play-state:paused") && h.includes("prefers-reduced-motion") && h.includes('aria-hidden="true" tabindex="-1"'));
  assert.ok(ok(r("feed", "fd3", { urls: POSTS })).split("@keyframes").length === 2);
});
test("social feed: unknown sites and empty list are refused; captions are escaped", () => {
  assert.ok("error" in r("feed", "fd1", { urls: "https://evil.example/post" }));
  assert.ok("error" in r("feed", "fd1", { urls: "https://www.instagram.com/reel/Cabcde12345/\nhttps://evil.example/x" }));
  assert.ok("error" in r("feed", "fd1", { urls: "" }));
  assert.ok(!ok(r("feed", "fd4", { urls: "https://x.com/a/status/1 | <img onerror=x>" })).includes("<img"));
});
test("forms: more kinds and styles, optional phone and consent", () => {
  const kinds = ["contact", "newsletter", "demo", "booking", "quote", "support", "feedback", "rsvp", "callback", "waitlist"];
  for (const kind of kinds) for (const v of ["f1", "f2", "f3", "f4", "f5", "f6"]) {
    const h = ok(r("form", v, { kind, to: "hello@example.com", phone: "yes", consent: "yes" }));
    assert.ok(h.includes('action="mailto:hello@example.com') && h.includes('name="consent"') && !/<script/i.test(h), `${kind} ${v}`);
  }
  assert.ok(ok(r("form", "f1", { kind: "contact", to: "a@b.co", phone: "yes" })).includes('name="phone"'));
  assert.ok(!ok(r("form", "f1", { kind: "contact", to: "a@b.co" })).includes('name="phone"'));
});
test("forms: a form service address posts there, with spam trap; other hosts refused", () => {
  const h = ok(r("form", "f3", { kind: "contact", connect: "form service", endpoint: "https://formspree.io/f/abcdwxyz", thanks: "thanks.html", key: "" }));
  assert.ok(h.includes('action="https://formspree.io/f/abcdwxyz"') && h.includes('name="_gotcha"') && h.includes('name="_next" value="thanks.html"') && !h.includes("mailto:"));
  assert.ok(ok(r("form", "f1", { kind: "contact", connect: "form service", endpoint: "https://api.web3forms.com/submit", key: "abc12345-def6" })).includes('name="access_key" value="abc12345-def6"'));
  for (const bad of ["https://evil.example/collect", "http://formspree.io/f/abc", "javascript:alert(1)", ""]) assert.ok("error" in r("form", "f1", { kind: "contact", connect: "form service", endpoint: bad }), bad);
  assert.ok("error" in r("form", "f1", { kind: "contact", connect: "email app", to: "nope" }));
});
