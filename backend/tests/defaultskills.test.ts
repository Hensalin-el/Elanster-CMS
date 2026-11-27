import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_DESIGN_SKILLS, defaultSkillLinks, withDefaultSkills } from "../src/lib/defaultskills";

test("every build gets the default design skills without the client asking", () => {
  assert.deepEqual(defaultSkillLinks(""), DEFAULT_DESIGN_SKILLS);
  assert.equal(withDefaultSkills("", ""), DEFAULT_DESIGN_SKILLS.join("\n"));
  assert.equal(withDefaultSkills(undefined, ""), DEFAULT_DESIGN_SKILLS.join("\n"));
});

test("the typed links come first and a repeated link is only listed once", () => {
  const mine = "https://github.com/acme/skills/tree/main/skills/web";
  assert.equal(withDefaultSkills(mine, "").split("\n")[0], mine);
  const dup = DEFAULT_DESIGN_SKILLS[0] + "/";
  const r = withDefaultSkills(dup, "").split("\n");
  assert.equal(r.length, 1, "the same skill typed with a trailing slash is not added twice");
});

test("the default list can be replaced or switched off with the setting", () => {
  assert.deepEqual(defaultSkillLinks("https://github.com/a/b, https://github.com/c/d\nnot-a-link"), ["https://github.com/a/b", "https://github.com/c/d"]);
  for (const off of ["0", "off", "none", "false"]) assert.deepEqual(defaultSkillLinks(off), []);
  assert.equal(withDefaultSkills("", "off"), "");
  assert.equal(withDefaultSkills("https://github.com/x/y", "off"), "https://github.com/x/y", "typed links still count when the default is off");
});
