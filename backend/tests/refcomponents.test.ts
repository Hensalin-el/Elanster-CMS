import { test } from "node:test";
import assert from "node:assert/strict";
import { componentLines, COMPONENT_PROBE, type SeenComponent } from "../src/lib/refcomponents";
import { KIT, kitNeeds } from "../src/lib/motionkit";

test("what the reference is made of becomes instructions that name the kit's own components", () => {
  const found: SeenComponent[] = [{ id: "dust", why: "2 large canvas(es) fill a section", mode: "wave" }, { id: "bigtitle", why: "5 huge muted section titles" }, { id: "accordion", why: "a row of tiles" }, { id: "marquee", why: "1 loop" }];
  const t = componentLines(found).join("\n");
  assert.match(t, /COMPONENTS SEEN/); assert.match(t, /data-dust="wave"/); assert.match(t, /data-bigtitle/); assert.match(t, /data-accordion/); assert.match(t, /data-marquee/);
  assert.deepEqual(componentLines([]), []); assert.deepEqual(componentLines(undefined), []);
  assert.equal(componentLines([{ id: "dust", why: "x" }, { id: "dust", why: "y" }]).filter((l) => l.startsWith("- dust")).length, 1, "each component once");
});

test("every component the probe can report exists in the kit and is switched on by its attribute", () => {
  for (const id of ["dust", "accordion", "bigtitle", "marquee", "scrollwords", "poly"]) assert.ok(KIT.some((k) => k.id === id), `${id} is a kit module`);
  assert.deepEqual(kitNeeds(`<section data-dust="bokeh"><p data-bigtitle>x</p><div data-accordion><i data-acc-item></i></div></section>`).sort(), ["accordion", "bigtitle", "dust"]);
});

test("the probe is plain ES5 that reads structure only", () => {
  assert.ok(!/innerHTML|eval\(|=>|\blet\b|\bconst\b|textContent\s*=/.test(COMPONENT_PROBE));
});

test("a pinned layer drawing on the reference asks for the kit's scroll-linked layer stack, and a still picture does not count as one", async () => {
  const { compareFacts } = await import("../src/lib/refframe");
  const t = componentLines([{ id: "layerstack", why: "a drawing pinned while 4 text blocks scroll past it" }]).join("\n");
  assert.match(t, /data-layerstack/); assert.match(t, /data-layer-part/); assert.match(t, /never a still <img>/);
  assert.deepEqual(kitNeeds(`<div data-layerstack><div data-layer="1"></div><div data-layer-art><svg><g data-layer-part="1"></g></svg></div></div>`), ["layerstack"]);
  const ref = "- layerstack: the reference has a drawing pinned while 4 text blocks scroll past it";
  const still = compareFacts(ref, ref, `<div class="layers-art"><img src="images/art-layers.svg"></div>`);
  assert.ok(still.some((g) => g.id === "compare-component-layerstack"), "a still picture is still a gap");
  const live = compareFacts(ref, "", `<div data-layerstack><div data-layer-art></div></div>`);
  assert.ok(!live.some((g) => g.id === "compare-component-layerstack"), "the kit's stack closes the gap");
  const k = KIT.find((m) => m.id === "layerstack")!; assert.ok(!/=>|\blet\b|\bconst\b/.test(k.js), "plain ES5");
});

test("a canvas that paints one object in the hero asks for the kit's animated cube, not a dust field", () => {
  const t = componentLines([{ id: "isocube", why: "an animated drawn object on the right of the hero", mode: "right" }]).join("\n");
  assert.match(t, /data-isocube="4"/); assert.match(t, /on the right/); assert.match(t, /never a still picture/); assert.match(t, /do not use data-dust/);
  assert.match(COMPONENT_PROBE, /getImageData/, "the probe reads the canvas pixels");
  assert.deepEqual(kitNeeds(`<div data-isocube="4" data-band="1"></div>`), ["isocube"]);
  const k = KIT.find((m) => m.id === "isocube")!; assert.ok(!/=>|\blet\b|\bconst\b/.test(k.js), "plain ES5"); assert.match(k.js, /if\(rm\)\{place\(0\);return;\}/, "still for reduced motion");
});

test("a picture that appears block by block on the reference asks for the kit's pixel reveal, and the compare flags a build without it", async () => {
  const { compareFacts } = await import("../src/lib/refframe");
  const t = componentLines([{ id: "pixels", why: "4 picture(s) that appear square by square", mode: "70" }]).join("\n");
  assert.match(t, /data-pixels="70"/); assert.match(t, /product screen/); assert.match(t, /never on text/);
  assert.deepEqual(kitNeeds(`<figure data-pixels="60"><img src="a.jpg" alt=""></figure>`), ["pixels"]);
  assert.deepEqual(kitNeeds(`<figure data-pixels-color="#000"></figure>`), [], "only the main attribute switches it on");
  const ref = "- pixels: the reference has 4 picture(s) that appear square by square";
  assert.ok(compareFacts(ref, "", `<figure><img src="a.jpg"></figure>`).some((g) => g.id === "compare-component-pixels"), "a plain picture is a gap");
  assert.ok(!compareFacts(ref, "", `<figure data-pixels><img src="a.jpg"></figure>`).some((g) => g.id === "compare-component-pixels"), "the kit's reveal closes it (its blocks are gone once revealed, so the attribute counts)");
  const k = KIT.find((m) => m.id === "pixels")!; assert.ok(!/=>|\blet\b|\bconst\b/.test(k.js), "plain ES5"); assert.match(k.js, /box\.__px\|\|rm/, "nothing covers the picture for reduced motion");
});

test("the pixel reveal in a real browser: the probe sees a reference-style block grid, and the kit's blocks cover the picture and then go", async (t) => {
  const { evalInSite } = await import("../src/lib/rendercheck");
  const { buildKit, pickKit } = await import("../src/lib/motionkit");
  const k = buildKit(pickKit(["pixels"]));
  // the reference's pattern: a picture with a grid of identical square, non-clickable blocks over it
  const cells = Array.from({ length: 24 }, () => `<div style="width:70px;height:70px;background:#16171a;pointer-events:none"></div>`).join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>px</title><link rel="stylesheet" href="css/kit.css"><style>body{margin:0;background:#16171a}</style></head><body>
<div style="position:relative;width:420px;height:280px"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="" style="width:420px;height:280px"><div style="position:absolute;inset:0;display:flex;flex-wrap:wrap">${cells}</div></div>
<div style="height:1400px"></div><figure id="p" data-pixels="60" style="margin:0;width:400px;height:250px;background:#e33"><p>Product screen</p></figure><div style="height:600px"></div><script src="js/kit.js"></script></body></html>`;
  const scenario = `(async function(){var sleep=function(ms){return new Promise(function(r){setTimeout(r,ms)})};var o={};var probe=${COMPONENT_PROBE};o.seen=probe.filter(function(c){return c.id==='pixels'}).map(function(c){return c.mode});
var p=document.querySelector('#p');await sleep(200);var g=p.querySelector('.px-grid');o.cells=g?g.children.length:0;o.cellColor=g&&g.children[0]?getComputedStyle(g.children[0]).backgroundColor:'';o.coveredBefore=g?[].slice.call(g.children).every(function(c){return getComputedStyle(c).opacity==='1'}):false;o.text=p.textContent.trim();
p.scrollIntoView({block:'center'});await sleep(600);var g2=p.querySelector('.px-grid');o.midGone=g2?[].slice.call(g2.children).filter(function(c){return c.style.opacity==='0'}).length:-1;await sleep(1300);o.after=!!p.querySelector('.px-grid');return o})()`;
  const r = await evalInSite([{ path: "index.html", content: html }, ...k.files], scenario, { width: 1280, height: 800, timeoutMs: 60_000 });
  if (!r.available) return t.skip("no Chrome or Edge on this machine");
  assert.ok(!r.error, r.error);
  const o = r.value as { seen: string[]; cells: number; cellColor: string; coveredBefore: boolean; text: string; midGone: number; after: boolean };
  assert.deepEqual(o.seen, ["70"], "the probe reports the reference's block grid and its block size");
  assert.equal(o.cells, 7 * 5, "400x250 at 60px: 7 columns, 5 rows"); assert.equal(o.cellColor, "rgb(22, 23, 26)", "blocks take the page's ground colour");
  assert.equal(o.coveredBefore, true, "covered until it is seen"); assert.equal(o.text, "Product screen", "the content underneath is unchanged");
  assert.ok(o.midGone > 0 && o.midGone < 35, `part way through, some blocks are gone (${o.midGone})`); assert.equal(o.after, false, "and the grid is removed at the end");
});
