import { test } from "node:test";
import assert from "node:assert/strict";
import { isGradient, setElementStyle, SHAPES } from "../src/lib/elementstyle";

const page = `<!doctype html><html><head><title>x</title></head><body><main><section class="band"><h2>Hello</h2><img src="images/a.jpg" alt="A"></section></main></body></html>`;
const files = [{ path: "index.html", content: page }] as never;
const html = (r: ReturnType<typeof setElementStyle>) => (r.ok ? r.files[0].content : r.error);

test("only the gradients the picker makes are accepted", () => {
  for (const ok of ["linear-gradient(135deg, #ff7a59 0%, #5b6cff 100%)", "linear-gradient(90deg, #111 0%, #abc 50%, #fff 100%)", "radial-gradient(circle at center, #fdfbfb 0%, #e2d1c3 100%)", "linear-gradient(#000, rgba(0,0,0,.5))"])
    assert.ok(isGradient(ok), ok);
  for (const bad of ["url(x.jpg)", "linear-gradient(135deg, #fff)", "linear-gradient(135deg, #fff 0%, #000 100%); color:red", "linear-gradient(135deg, red 0%, blue 100%), url(javascript:alert(1))", "expression(alert(1))", "linear-gradient(135deg, #fff 0%, #000 100%)" + " ".repeat(300)])
    assert.equal(isGradient(bad), false, bad);
});

test("a gradient background is set and removed", () => {
  const g = "linear-gradient(135deg, #ff7a59 0%, #5b6cff 100%)";
  const r = setElementStyle(files, "index.html", [0, 0], ["main", "section"], { gradient: g });
  assert.ok(r.ok, html(r)); assert.ok(html(r).includes(`style="background-image:${g}"`), html(r));
  const back = setElementStyle(r.ok ? r.files : files, "index.html", [0, 0], ["main", "section"], { gradient: "" });
  assert.ok(back.ok); assert.ok(!/background-image/.test(html(back)));
  assert.equal(setElementStyle(files, "index.html", [0, 0], ["main", "section"], { gradient: "url(x.jpg)" }).ok, false);
});

test("gradient text fills the letters, and removing it leaves the heading plain", () => {
  const g = "linear-gradient(90deg, #ff7a59 0%, #5b6cff 100%)";
  const r = setElementStyle(files, "index.html", [0, 0, 0], ["main", "section", "h2"], { textGradient: g });
  assert.ok(r.ok, html(r));
  for (const d of [`background-image:${g}`, "-webkit-background-clip:text", "background-clip:text", "-webkit-text-fill-color:transparent"]) assert.ok(html(r).includes(d), d);
  const back = setElementStyle(r.ok ? r.files : files, "index.html", [0, 0, 0], ["main", "section", "h2"], { textGradient: "" });
  assert.ok(back.ok); assert.ok(!/<h2 style=/.test(html(back)), html(back));
});

test("a picture shape is a fixed name, and Original takes the shape off again", () => {
  const r = setElementStyle(files, "index.html", [0, 0, 1], ["main", "section", "img"], { shape: "circle" });
  assert.ok(r.ok, html(r)); assert.match(html(r), /<img[^>]*style="[^"]*border-radius:50%/);
  const hex = setElementStyle(r.ok ? r.files : files, "index.html", [0, 0, 1], ["main", "section", "img"], { shape: "hexagon" });
  assert.ok(hex.ok); assert.match(html(hex), /clip-path:polygon/); assert.ok(!/border-radius:50%/.test(html(hex)), "the old shape is replaced");
  const none = setElementStyle(hex.ok ? hex.files : files, "index.html", [0, 0, 1], ["main", "section", "img"], { shape: "none" });
  assert.ok(none.ok); assert.ok(!/clip-path|border-radius/.test(html(none)), html(none));
  assert.equal(setElementStyle(files, "index.html", [0, 0, 1], ["main", "section", "img"], { shape: "polygon(0 0)" }).ok, false);
  assert.ok(Object.keys(SHAPES).length >= 9);
});
