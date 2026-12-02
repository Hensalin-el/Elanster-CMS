import { test } from "node:test";
import assert from "node:assert/strict";
import { resizeBox } from "../../frontend/src/lib/vectorGeometry";

const b = { x: 100, y: 50, w: 80, h: 40 };

test("a corner keeps the shape and stays anchored on the opposite corner", () => {
  assert.deepEqual(resizeBox(b, "se", 40, 5, false, 8), { x: 100, y: 50, w: 120, h: 60 });
  const nw = resizeBox(b, "nw", -40, 0, false, 8);   // pulled up-left: the bottom-right corner stays at (180, 90)
  assert.equal(nw.x + nw.w, 180); assert.equal(nw.y + nw.h, 90); assert.equal(nw.w, nw.h * 2);
});

test("an edge stretches one side only; Shift keeps the shape around the middle", () => {
  assert.deepEqual(resizeBox(b, "e", 20, 99, false, 8), { x: 100, y: 50, w: 100, h: 40 });
  assert.deepEqual(resizeBox(b, "n", 99, -10, false, 8), { x: 100, y: 40, w: 80, h: 50 });
  const k = resizeBox(b, "e", 40, 0, true, 8);
  assert.equal(k.w, 120); assert.equal(k.h, 60); assert.equal(k.y, 40);
});

test("never smaller than the minimum, with or without the shape kept", () => {
  assert.equal(resizeBox(b, "w", 500, 0, false, 8).w, 8);
  const c = resizeBox(b, "se", -500, -500, false, 8);
  assert.equal(Math.min(c.w, c.h), 8);
});
