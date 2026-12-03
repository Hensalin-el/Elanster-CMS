import { test } from "node:test";
import assert from "node:assert/strict";
import { repairRails } from "../src/lib/rails";

const f = (c: string) => [{ path: "css/style.css", content: c }];
test("moves the wrapper border to one full-height line pair", () => {
  const r = repairRails(f(".wrap{max-width:1312px;margin:0 auto;padding-inline:20px;border-inline:1px solid #d5dcda}\n.sec{padding-block:80px}"));
  assert.equal(r.fixed, true);
  const css = r.files[0].content;
  assert.doesNotMatch(css.split("/* rails")[0], /border-inline/);
  assert.match(css, /body::before\{[^}]*border-inline:1px solid #d5dcda/);
  assert.match(css, /width:min\(1312px,100%\)/);
});
test("does nothing without a wrapper border, and twice is the same", () => {
  assert.equal(repairRails(f(".wrap{max-width:1000px}")).fixed, false);
  const once = repairRails(f(".wrap{max-width:900px;border-inline:1px solid red}"));
  assert.equal(repairRails(once.files).fixed, false);
});
