import { test } from "node:test";
import assert from "node:assert/strict";
import { SAMPLER, entrancesFrom, summarize, compareMotion } from "../src/lib/motiondiff";

type Snap = [string, number, number, number, number, number];
const frame = (t: number, op: number, ty: number): { t: number; els: Snap[] } => ({ t, els: [["e1", op, 0, ty, 1, 100]] });

test("an element that rises and fades in is one entrance, with its distance and time", () => {
  const e = entrancesFrom([frame(0, 0, 30), frame(100, 0.3, 20), frame(200, 0.7, 8), frame(300, 1, 0), frame(400, 1, 0), frame(500, 1, 0)]);
  assert.equal(e.length, 1); assert.equal(e[0].kind, "down"); assert.equal(e[0].dist, 30); assert.equal(e[0].fade, true); assert.equal(e[0].ms, 300);
});
test("a still element is not an entrance", () => { assert.deepEqual(entrancesFrom([frame(0, 1, 0), frame(100, 1, 0), frame(200, 1, 0)]), []); });
test("fewer entrances and a missing kind become gaps", () => {
  const ref = summarize([{ kind: "left", dist: 60, fade: true, ms: 800 }, { kind: "left", dist: 60, fade: true, ms: 800 }, { kind: "down", dist: 30, fade: true, ms: 600 }, { kind: "down", dist: 30, fade: true, ms: 600 }], 5);
  const mine = summarize([{ kind: "down", dist: 90, fade: true, ms: 200 }], 5);
  const ids = compareMotion(ref, mine).map((g) => g.id);
  assert.ok(ids.includes("compare-motion-amount")); assert.ok(ids.includes("compare-motion-left-missing")); assert.ok(ids.includes("compare-motion-down-distance")); assert.ok(ids.includes("compare-motion-down-time"));
  assert.deepEqual(compareMotion(ref, ref), []);
});
test("the sampler is valid ES5 JavaScript", () => { assert.doesNotThrow(() => new Function("return " + SAMPLER)); assert.doesNotMatch(SAMPLER, /=>|\blet\b|\bconst\b|innerHTML/); });
