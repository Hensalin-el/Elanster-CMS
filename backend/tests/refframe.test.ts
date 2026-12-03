import { test } from "node:test";
import assert from "node:assert/strict";
import { FRAME_PROBE, frameLines } from "../src/lib/refframe";

test("no lines gives no text", () => { assert.deepEqual(frameLines({}), []); assert.deepEqual(frameLines(null), []); });
test("rails, hairlines and a grid become instructions", () => {
  const t = frameLines({ rails: { left: 64, right: 1376, width: 1, color: "#e5e5e5", tall: 9000 }, rules: { sections: 8, total: 9 }, pattern: { kind: "grid", size: 40 } }).join("\n");
  assert.match(t, /vertical rails/); assert.match(t, /1376px/); assert.match(t, /horizontal hairlines/); assert.match(t, /grid background of about 40px/);
});
test("the probe is plain ES5 and never writes to the page", () => {
  assert.doesNotMatch(FRAME_PROBE, /innerHTML|eval\(|=>|\blet\b|\bconst\b/);
});

import { compareFacts } from "../src/lib/refframe";
test("what the reference has and the build lacks becomes a gap", () => {
  const ref = "- vertical rails: x\n- a repeating grid background of about 24px y\n- dust: the reference has 1 large canvas(es)";
  const mine = "- horizontal hairlines: 3 z";
  const ids = compareFacts(ref, mine).map((g) => g.id);
  assert.deepEqual(ids.sort(), ["compare-component-dust", "compare-frame-pattern", "compare-frame-rails"]);
  assert.deepEqual(compareFacts(ref, ref), []);
});
test("a kit component present in the built html counts as built", () => {
  const ref = "- marquee: the reference has 1 endlessly looping strip(s)";
  assert.deepEqual(compareFacts(ref, "", '<div class="cta-strip" data-marquee></div>'), []);
  assert.equal(compareFacts(ref, "", "<div></div>").length, 1);
});

test("the probe is valid JavaScript (a syntax slip silently empties every frame measurement)", () => {
  assert.doesNotThrow(() => new Function("return " + FRAME_PROBE));
});

test("tick marks and diamonds are not reported when the page has no side lines", async () => {
  const { frameLines } = await import("../src/lib/refframe");
  assert.deepEqual(frameLines({ ticks: { count: 14, step: 553 }, diamonds: { count: 3 } } as never), []);
});
