import { test } from "node:test";
import assert from "node:assert/strict";
import { strayTints } from "../src/lib/straytint";

const css = (c: string) => [{ path: "css/style.css", content: c }];
test("flags a peach band on a blue site", () => {
  assert.deepEqual(strayTints(css(":root{--accent:#2563eb;--bg-alt:#fff6f3}")).stray, ["#fff6f3"]);
});
test("accepts a tint of the brand, white and greys", () => {
  assert.deepEqual(strayTints(css(":root{--accent:#2563eb;--bg-alt:#eef3ff;--bg:#fff}.a{background:#f4f5f4}")).stray, []);
});
test("uses the client colour when given", () => {
  assert.deepEqual(strayTints(css(".a{background:#e8f7f0}"), "#2563eb").stray, ["#e8f7f0"]);
});
