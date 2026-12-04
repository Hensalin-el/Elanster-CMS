import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProfile, isSerifFamily, tidy, type DesignProfile } from "../src/lib/refprofile";
import { designTags, matchTaste } from "../src/lib/tastematch";
import type { Ref } from "../src/lib/framerrefs";

const cream = [248, 241, 230, 0], dark = [14, 16, 20, 0], photo = [90, 90, 90, 1];

test("serif faces are told from sans faces by name when the letter test did not run", () => {
  assert.ok(isSerifFamily('"Cormorant Garamond", Georgia, serif'));
  assert.ok(isSerifFamily("Playfair Display, serif"));
  assert.ok(!isSerifFamily("Inter, system-ui, sans-serif"));
  assert.ok(!isSerifFamily('"Darker Grotesque", sans-serif'));
});

test("a page sampled mostly on a cream ground is light and earthy; photo points do not count as ground", () => {
  const p = buildProfile("https://a.test/", { headFont: '"Cormorant Garamond", serif', serifInk: true, accent: [140, 60, 40], fullHero: true, photos: 6, hidden: 12 }, [...Array(30).fill(cream), ...Array(20).fill(photo)], 9);
  assert.equal(p.dark, false); assert.ok(p.bgSat > 0.05); assert.ok(p.bgHue < 55);
  assert.equal(p.serifHead, true); assert.equal(p.accent, "#8c3c28"); assert.equal(p.reveal, true);
  const tags = designTags(p);
  for (const t of ["Light", "Earthy", "Serif headings", "Full-screen hero", "Photos", "Scroll animations"]) assert.ok(tags.includes(t), t);
});

test("the browser's default link blue is not an accent, and a grotesk face is never called serif", () => {
  const p = tidy({ ...buildProfile("https://b.test/", { headFont: "Darker Grotesque", serifInk: true }, Array(20).fill(dark), 5), accent: "#0000ee", accentSat: 1, accentHue: 240 } as DesignProfile);
  assert.equal(p.accent, null); assert.equal(p.serifHead, false); assert.equal(p.dark, true);
});

test("the matcher checks the answers against the measured design, so different tastes pick different references", () => {
  const ref = (slug: string): Ref => ({ source: "webflow", slug, name: slug, creator: null, categories: ["church"], categoryLabels: ["Church"], url: "https://x.test/" + slug, description: "Church template", tags: ["Church"], status: "", image: null, preview: `https://${slug}.webflow.io/`, price: null });
  const warm = buildProfile("https://warm.webflow.io/", { headFont: "Lora", serifInk: true, fullHero: true, photos: 8, hidden: 20 }, Array(30).fill(cream), 9);
  const night = buildProfile("https://night.webflow.io/", { headFont: "Inter", serifInk: false, h1px: 96, h1weight: 800, fullHero: true, photos: 6, accent: [250, 200, 40] }, Array(30).fill(dark), 8);
  const profiles = { warm, night };
  const a = matchTaste({ kind: "Church", styles: ["Editorial"], color: "Earthy and natural", type: "Elegant and refined" }, [ref("night"), ref("warm")], 2, profiles);
  assert.equal(a.matches[0].slug, "warm"); assert.ok(a.matches[0].measured);
  assert.ok(a.matches[0].reasons.some((r) => /measured on its live page/.test(r)));
  const b = matchTaste({ kind: "Church", styles: ["Dark cinematic"], color: "Dark and moody", type: "Bold and expressive" }, [ref("warm"), ref("night")], 2, profiles);
  assert.equal(b.matches[0].slug, "night");
});

test("a reference whose page answered with a security check is never offered as one the AI can see", () => {
  const ref: Ref = { source: "other", slug: "walled", name: "Walled", creator: null, categories: ["church"], categoryLabels: ["Church"], url: "https://x.test/w", description: "Church", tags: [], status: "", image: null, preview: "https://walled.example/", price: null };
  const blocked = { ...buildProfile("https://walled.example/", {}, [], 0), blocked: true };
  const r = matchTaste({ kind: "Church" }, [ref], 1, { walled: blocked });
  assert.equal(r.matches[0].seeable, false);
  assert.deepEqual(designTags(blocked), ["Can't be opened (security check)"]);
});
