import { test } from "node:test";
import assert from "node:assert/strict";
import { photoQueries } from "../src/lib/prompts";

test("an art gallery gets art searches, not office or children photos", () => {
  const q = photoQueries("Art gallery and exhibition space", "Art classes for children, paintings and sculpture exhibitions in Nagercoil").join(" | ");
  assert.match(q, /art gallery|painting|sculpture/); assert.doesNotMatch(q, /office|meeting|children playing/);
});
test("a crafts shop gets craft searches", () => { assert.match(photoQueries("Art house selling paintings and handicrafts", "wood and stone carvings by artisans").join(" | "), /craft|sculpture|painting/); });
test("a nursery still gets children photos", () => { assert.match(photoQueries("Nursery school", "our nursery and preschool").join(" | "), /children playing/); });

test("art and craft kinds are recognised so their photos are not refused as drawings or museum pieces", async () => {
  const { ART_KIND } = await import("../src/lib/stockphotos");
  assert.ok(ART_KIND.test("Art gallery and exhibition space")); assert.ok(ART_KIND.test("Art house selling paintings and handicrafts")); assert.ok(!ART_KIND.test("Physiotherapy clinic"));
});
