import { test } from "node:test";
import assert from "node:assert/strict";
import { LIBS, catalogText, pickLibs, vendorTags } from "../src/lib/techcatalog";

test("every library is pinned to an exact version on the CDN, has a licence, and a usage line the AI can follow", () => {
  assert.equal(new Set(LIBS.map((l) => l.id)).size, LIBS.length, "duplicate id");
  for (const l of LIBS) {
    assert.ok(l.license && l.use.length > 20 && l.usage.length > 20 && l.global, `${l.id}: incomplete`);
    for (const u of [...l.js, ...l.css]) assert.match(u, /^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:@[\w.-]+\/)?[^@/]+@\d+\.\d+\.\d+\//, `${l.id}: ${u} must be pinned to an exact version`);
  }
});

test("the image and illustration helpers are there, MIT, and offered to the planner", () => {
  for (const id of ["animejs", "mediumzoom", "lazysizes", "rellax"]) {
    const l = LIBS.find((x) => x.id === id); assert.ok(l, id); assert.equal(l!.license, "MIT");
    assert.match(catalogText(), new RegExp(`- ${id}:`));
  }
});

test("picks: unknown names are dropped, at most four, one reveal system, ScrollTrigger brings GSAP", () => {
  assert.deepEqual(pickLibs(["nope", 5, null]).map((l) => l.id), []);
  assert.ok(pickLibs(["gsap", "scrolltrigger", "lenis", "swiper", "animejs", "rellax"]).length <= 4);
  assert.ok(pickLibs(["scrolltrigger"]).some((l) => l.id === "gsap"));
  assert.ok(!pickLibs(["aos", "gsap"]).some((l) => l.id === "aos"));
  assert.deepEqual(pickLibs(["animejs", "mediumzoom"]).map((l) => l.id), ["animejs", "mediumzoom"]);
});

test("vendor tags load libraries before the site's own script and styles in the head", () => {
  const t = vendorTags([{ path: "js/vendor/anime.min.js", content: "x" }, { path: "js/vendor/gsap.min.js", content: "y" }, { path: "css/vendor/a.css", content: "z" }]);
  assert.ok(t.body.indexOf("gsap.min.js") < t.body.indexOf("anime.min.js"));
  assert.match(t.head, /css\/vendor\/a\.css/);
});
