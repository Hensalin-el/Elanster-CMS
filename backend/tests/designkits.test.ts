import { test } from "node:test";
import assert from "node:assert/strict";
import { BUILD_KITS, KITS, MAX_KITS, defaultKitIds, kitLinks, kitSkills, researchKitLinks } from "../src/lib/designkits";
import { parseGitLink } from "../src/lib/skillsource";

test("every GitHub design kit is a real, well-formed, commit-pinned link; built-in kits carry their text", () => {
  const ids = new Set<string>();
  for (const k of KITS) {
    assert.ok(!ids.has(k.id), `duplicate id ${k.id}`); ids.add(k.id);
    assert.ok(k.about.length > 20 && k.licence && k.by && k.chars > 0, `${k.id}: missing details`);
    if (k.text) { assert.equal(k.link, "", `${k.id}: a built-in kit has no link`); assert.equal(k.chars, k.text.length); continue; }
    const g = parseGitLink(k.link);
    assert.ok(g, `${k.id}: link does not parse`);
    assert.equal(g.kind, "file", `${k.id}: must be a single file link`);
    assert.match(g.ref, /^[0-9a-f]{40}$/, `${k.id}: must be pinned to a full commit hash, not a branch`);
    assert.equal(`${g.owner}/${g.repo}`, k.repo, `${k.id}: repo name does not match the link`);
    assert.match(g.path, /\.md$/);
  }
});

test("kitLinks and kitSkills ignore unknown ids and repeats and stop at the limit", () => {
  const fd = KITS.find((k) => k.id === "frontend-design")!;
  assert.deepEqual(kitLinks(["nope", "", "frontend-design", "frontend-design"]), [fd.link]);
  assert.equal(kitLinks(KITS.map((k) => k.id)).length + kitSkills(KITS.map((k) => k.id)).length <= MAX_KITS, true);
  assert.deepEqual(kitLinks([]), []);
  const std = kitSkills(["elanster-standards", "frontend-design"]);
  assert.equal(std.length, 1);
  assert.equal(std[0].path, "elanster-standards");
  assert.match(std[0].text, /prefers-reduced-motion/);
});

test("the studio standards are for static sites: no framework or package advice", () => {
  const t = KITS.find((k) => k.id === "elanster-standards")!.text!;
  assert.ok(!/\bnpm\b|\bnext\.js\b|\breact\b|gsap|framer/i.test(t), "the standards must not tell a static build to use a framework or a package");
  assert.match(t, /reduced-motion/);
});

test("research kits are for the research step only: never offered in the picker and never read by a build", () => {
  const research = KITS.filter((k) => k.stage === "research");
  assert.ok(research.length >= 2, "at least two research kits");
  assert.equal(researchKitLinks().length, research.length);
  assert.ok(research.every((k) => k.group === "Research" && parseGitLink(k.link)));
  assert.ok(BUILD_KITS.every((k) => k.stage !== "research") && BUILD_KITS.length === KITS.length - research.length);
  assert.deepEqual(kitLinks(research.map((k) => k.id)), [], "a build cannot pick a research kit");
  assert.ok(!defaultKitIds().some((id) => research.some((k) => k.id === id)));
});

test("there are animation kits and they are off by default", () => {
  const motion = KITS.filter((k) => k.group === "Motion");
  assert.ok(motion.length >= 4, `${motion.length} motion kits`);
  assert.ok(motion.filter((k) => k.on).length === 0, "motion kits are opt-in (the studio standards already carry the motion rules)");
});

test("every AI path uses every design kit: the defaults are all the build kits, never a choice in a form", () => {
  const on = defaultKitIds();
  assert.deepEqual([...on].sort(), BUILD_KITS.map((k) => k.id).sort());
  assert.ok(on.length <= MAX_KITS, `${on.length} kits, room for ${MAX_KITS}`);
  assert.ok(!KITS.filter((k) => k.stage === "research").some((k) => on.includes(k.id)), "research kits are read by the research step, not the builders");
});
