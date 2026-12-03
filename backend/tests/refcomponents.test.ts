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
