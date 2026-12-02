import { test } from "node:test";
import assert from "node:assert/strict";
import type { DraftFile } from "../src/db/schema";
import { listSections, pasteSection } from "../src/lib/sectionstyles";
import { moveElementInto, fitIcon } from "../src/lib/elementremove";

const page = (body: string) => `<!doctype html><html><head><title>x</title></head><body>${body}</body></html>`;
const A = page(`<header><nav><a href="a">A</a></nav></header><main><section id="one"><h2>One</h2></section><section id="two"><h2>Two</h2></section><section id="three"><h2>Three</h2></section></main><footer><p>F</p></footer>`);
const B = page(`<header><nav><a href="a">A</a></nav></header><main><section id="b1"><h2>Bee</h2></section></main><footer><p>F</p></footer>`);
const files = (): DraftFile[] => [{ path: "index.html", content: A }, { path: "about.html", content: B }] as DraftFile[];
const order = (html: string) => [...html.matchAll(/<h2>(\w+)<\/h2>/g)].map((m) => m[1]).join(",");
const of = (fs: DraftFile[], p: string) => fs.find((f) => f.path === p)!.content;

test("copy and paste: a copy goes below the chosen section, on the same page or another, with fresh ids", () => {
  const s = listSections(A); const one = s.findIndex((x) => x.label === "One"), three = s.findIndex((x) => x.label === "Three");
  const r = pasteSection(files(), { page: "index.html", index: one, hash: s[one].hash }, { page: "index.html", after: three }, false);
  assert.ok(r.ok); assert.equal(order(of(r.files, "index.html")), "One,Two,Three,One");
  assert.match(of(r.files, "index.html"), /id="one-copy1"/);
  const sb = listSections(B); const r2 = pasteSection(files(), { page: "index.html", index: one }, { page: "about.html", after: sb.findIndex((x) => x.label === "Bee") }, false);
  assert.ok(r2.ok); assert.equal(order(of(r2.files, "about.html")), "Bee,One"); assert.match(of(r2.files, "about.html"), /id="one"/, "no clash, so the id is kept");
  assert.equal(order(of(r2.files, "index.html")), "One,Two,Three", "a copy leaves the original");
});

test("cut and paste moves a section (down, up, to another page) in one step, and never above the footer's end", () => {
  const s = listSections(A); const i = (l: string) => s.findIndex((x) => x.label === l);
  const down = pasteSection(files(), { page: "index.html", index: i("One") }, { page: "index.html", after: i("Three") }, true);
  assert.ok(down.ok); assert.equal(order(of(down.files, "index.html")), "Two,Three,One");
  const up = pasteSection(files(), { page: "index.html", index: i("Three") }, { page: "index.html", after: i("One") }, true);
  assert.ok(up.ok); assert.equal(order(of(up.files, "index.html")), "One,Three,Two");
  const away = pasteSection(files(), { page: "index.html", index: i("Two") }, { page: "about.html", after: null }, true);
  assert.ok(away.ok); assert.equal(order(of(away.files, "index.html")), "One,Three"); assert.equal(order(of(away.files, "about.html")), "Bee,Two");
  assert.match(of(away.files, "about.html"), /<h2>Two<\/h2><\/section>\s*<\/main>/, "at the end of the main area, above the footer");
  const foot = pasteSection(files(), { page: "index.html", index: i("One") }, { page: "index.html", after: s.findIndex((x) => x.tag === "footer") }, false);
  assert.ok(foot.ok); assert.ok(of(foot.files, "index.html").indexOf("<h2>One</h2>", 200) < of(foot.files, "index.html").indexOf("<footer"), "pasted after the footer means above it");
});

test("paste refuses a stale clipboard and headers or footers", () => {
  const s = listSections(A); const one = s.findIndex((x) => x.label === "One");
  const r = pasteSection(files(), { page: "index.html", index: one, hash: "not-the-same" }, { page: "index.html", after: 0 }, false);
  assert.ok(!r.ok && /changed/.test(r.error));
  const h = pasteSection(files(), { page: "index.html", index: s.findIndex((x) => x.tag === "header") }, { page: "about.html", after: 0 }, false);
  assert.ok(!h.ok);
});

test("an element can be moved into a box of another section", () => {
  const html = page(`<main><section><div class="a"><img src="p.jpg" alt="P"><p>Text</p></div></section><section><div class="b"><h3>Card</h3><p>Line</p></div></section></main>`);
  const fs = [{ path: "index.html", content: html }] as DraftFile[];
  // img: body>main>section[0]>div>img ; target: body>main>section[1]>div
  const r = moveElementInto(fs, "index.html", [0, 0, 0, 0], ["main", "section", "div", "img"], [0, 1, 0], ["main", "section", "div"], 1);
  assert.ok(r.ok); const out = of(r.files, "index.html");
  assert.match(out, /<div class="a"><p>Text<\/p><\/div>/); assert.match(out, /<div class="b"><h3>Card<\/h3><img src="p.jpg" alt="P"><p>Line<\/p><\/div>/);
  const end = moveElementInto(fs, "index.html", [0, 0, 0, 0], ["main", "section", "div", "img"], [0, 1, 0], ["main", "section", "div"], 99);
  assert.ok(end.ok); assert.match(of(end.files, "index.html"), /<p>Line<\/p><img src="p.jpg" alt="P"><\/div>/);
  const self = moveElementInto(fs, "index.html", [0, 0], ["main", "section"], [0, 0, 0], ["main", "section", "div"], 0);
  assert.ok(!self.ok, "never into itself");
});

test("an icon dropped into a button is sized to the text and sits after it", () => {
  const html = page(`<main><section><div class="a"><svg viewBox="0 0 48 48"><path d="M1 1"/></svg></div><div class="b"><a class="pill" href="x.html">Our story</a></div></section></main>`);
  const fs = [{ path: "index.html", content: html }] as DraftFile[];
  // svg: body>main>section>div[0]>svg ; target: body>main>section>div[1]>a
  const r = moveElementInto(fs, "index.html", [0, 0, 0, 0], ["main", "section", "div", "svg"], [0, 0, 1, 0], ["main", "section", "div", "a"], 99);
  assert.ok(r.ok, r.ok ? "" : r.error); const out = of(r.files, "index.html");
  assert.match(out, /<a class="pill" href="x.html">Our story<svg style="width:1.1em;height:1.1em;[^"]*" viewBox="0 0 48 48"><path d="M1 1"\/><\/svg><\/a>/);
  assert.match(out, /<div class="a"><\/div>/);
});
test("an icon that already has a size keeps it", () => {
  assert.equal(fitIcon('<svg width="40" viewBox="0 0 1 1"></svg>'), '<svg width="40" viewBox="0 0 1 1"></svg>');
  assert.match(fitIcon('<svg style="color:red" viewBox="0 0 1 1"></svg>'), /^<svg style="width:1.1em;[^"]*;color:red"/);
});
