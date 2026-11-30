import { test } from "node:test";
import assert from "node:assert/strict";
import { setElementStyle } from "../src/lib/elementstyle";

const page = `<!doctype html><html><head><title>x</title></head><body><main><section class="band"><h2>Hello</h2></section></main></body></html>`;
const files = [{ path: "index.html", content: page }] as never;
const html = (r: ReturnType<typeof setElementStyle>) => (r.ok ? r.files[0].content : r.error);

test("a section background can be one of the site's photos, under a dark tint, and cleared again", () => {
  const r = setElementStyle(files, "index.html", [0, 0], ["main", "section"], { backgroundPhoto: "images/online-1.jpg" });
  assert.ok(r.ok, html(r));
  assert.match(html(r), /<section class="band" style="background-image:linear-gradient\(rgba\(0,0,0,\.5\),rgba\(0,0,0,\.5\)\),url\('images\/online-1\.jpg'\);background-size:cover;background-position:center;color:#ffffff">/);
  const back = setElementStyle(r.ok ? r.files : files, "index.html", [0, 0], ["main", "section"], { backgroundPhoto: "" });
  assert.ok(back.ok); assert.ok(!/background-image/.test(html(back)));
});

test("only the site's own picture paths are accepted", () => {
  for (const bad of ["https://evil.example/x.jpg", "javascript:alert(1)", "images/x.svg", "images/a.jpg') ; color:red", "data:image/png;base64,AAA"]) {
    const r = setElementStyle(files, "index.html", [0, 0], ["main", "section"], { backgroundPhoto: bad });
    assert.equal(r.ok, false, bad);
  }
  assert.ok(setElementStyle(files, "index.html", [0, 0], ["main", "section"], { background: "#1f5fbf" }).ok, "a plain colour still works");
});
