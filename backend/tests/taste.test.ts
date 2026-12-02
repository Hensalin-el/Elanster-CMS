import { test } from "node:test";
import assert from "node:assert/strict";
import { matchTaste, groupsFor, scoreRef, tasteSchema } from "../src/lib/tastematch";
import type { Ref } from "../src/lib/framerrefs";

const ref = (o: Partial<Ref> & { slug: string; name: string }): Ref => ({ source: "framer", creator: null, categories: [], categoryLabels: [], url: "https://x.test/" + o.slug, description: "", tags: [], status: "", image: null, preview: "https://demo.test/" + o.slug, ...o } as Ref);
const pool = [
  ref({ slug: "forge", name: "Forge", categories: ["health"], categoryLabels: ["Health & Fitness"], description: "A dark, cinematic gym site with bold type." }),
  ref({ slug: "calm", name: "Calm", categories: ["health"], categoryLabels: ["Health & Fitness"], description: "A light, minimal yoga studio." }),
  ref({ slug: "saasy", name: "Saasy", categories: ["saas"], categoryLabels: ["SaaS"], description: "A dark, cinematic SaaS landing page." }),
  ref({ slug: "nodemo", name: "NoDemo", categories: ["health"], categoryLabels: ["Health & Fitness"], description: "dark cinematic gym", preview: undefined }),
];

test("kinds of site are mapped to library groups, including free wording", () => {
  assert.deepEqual(groupsFor("Gym"), ["health"]);
  assert.deepEqual(groupsFor("Fitness studio"), ["health"]);
  assert.ok(groupsFor("SaaS").includes("saas"));
  assert.deepEqual(groupsFor("zzz"), []);
});

test("a dark cinematic gym matches the dark gym reference first, with the reasons, and a SaaS site does not outrank it", () => {
  const r = matchTaste({ kind: "Gym", styles: ["Dark cinematic"], color: "Dark and moody" }, pool);
  assert.equal(r.matches[0].slug, "forge");
  assert.equal(r.noGoodMatch, false);
  assert.ok(r.matches[0].reasons.some((x) => /Health & Fitness/.test(x)) && r.matches[0].reasons.some((x) => /Dark cinematic/.test(x)));
  assert.ok(r.matches[0].points > r.matches[1].points);
  assert.ok(!r.matches.some((m) => m.slug === "nodemo"), "a reference with no live address is never offered");
  assert.equal(r.matches.find((m) => m.slug === "forge")!.outOf, 40 + 10 + 10);
});

test("points are computed from the rules only, and skipped questions add no maximum", () => {
  const a = scoreRef(pool[0], tasteSchema.parse({ kind: "Gym" }), ["health"]);
  assert.equal(a.points, 40); assert.equal(a.outOf, 40);
  const b = scoreRef(pool[1], tasteSchema.parse({ kind: "Gym", styles: ["Dark cinematic"] }), ["health"]);
  assert.equal(b.points, 40); assert.equal(b.outOf, 50);          // the style did not match: no points, but it was asked
  const c = scoreRef(pool[0], tasteSchema.parse({ kind: "Gym", layout: "Let AI decide", color: "Custom colors" }), ["health"]);
  assert.equal(c.outOf, 40);                                       // "let AI decide" and "custom" are skips
});

test("what the customer wants to avoid takes points off, at most nine", () => {
  const r = ref({ slug: "g", name: "G", categories: ["health"], categoryLabels: ["Health & Fitness"], description: "gradient, cards, animated, busy and generic" });
  const m = scoreRef(r, tasteSchema.parse({ kind: "Gym", avoid: ["Excessive gradients", "Too many cards", "Excessive animations", "Clutter", "Generic layouts"] }), ["health"]);
  assert.equal(m.points, 31);
});

test("no good match is said plainly, and an empty profile is not pretended to be a ranking", () => {
  const r = matchTaste({ kind: "Law firm", styles: ["Editorial"] }, pool);
  assert.equal(r.noGoodMatch, true); assert.match(r.message, /No reference in the library fits/);
  const e = matchTaste({}, pool); assert.equal(e.noGoodMatch, true); assert.match(e.message, /No question was answered/);
});

test("the real library has fitness references and the best one for a gym is a real, buildable reference", () => {
  const r = matchTaste({ kind: "Fitness gym", styles: ["Bold creative"], color: "Dark and moody", visuals: ["Real photography"] });
  assert.ok(r.matches.length >= 3);
  assert.ok(r.matches[0].categories.includes("health") && !!r.matches[0].preview);
  assert.equal(r.noGoodMatch, false);
});
