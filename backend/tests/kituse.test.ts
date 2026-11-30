import { test } from "node:test";
import assert from "node:assert/strict";
import { layoutIds, layoutMenu, layoutPlanText, layoutsFor } from "../src/lib/kituse";
import { sectionKeys } from "../src/lib/sectionrules";

test("the planner is offered the ready layouts by id, without the header and footer", () => {
  const m = layoutMenu();
  for (const k of ["hero", "how", "cta", "features", "contact", "gallery", "team", "testimonials", "pricing", "faq"]) assert.match(m, new RegExp(`- ${k}:`));
  assert.ok(!/- navbar:|- footer:/.test(m), "the shared design writes the header and footer");
  assert.match(m, /h3 \(Big picture with a text panel\)/);
  assert.match(layoutPlanText(), /\[hero:h3\]/);
});

test("a section line that names a layout hands that layout's markup to the page writer", () => {
  const ids = layoutIds(["[hero:h3] hero: a big photo", "[faq:f1] questions", "[faq:f1] again", "[nope:x9] unknown", "no token here", "[how:W2] steps"]);
  assert.deepEqual(ids, [{ type: "hero", id: "h3" }, { type: "faq", id: "f1" }, { type: "how", id: "w2" }]);
  const t = layoutsFor(["[hero:h3] hero: a big photo", "[how:w2] how it works"]);
  assert.match(t, /^READY LAYOUTS FOR THIS PAGE/); assert.match(t, /\[hero:h3\] Big picture with a text panel/); assert.match(t, /<h1/); assert.match(t, /<ol/);
  assert.equal(layoutsFor(["hero: no token", "faq: no token"]), "");
  assert.equal((layoutsFor(["[hero:h1]", "[hero:h2]", "[hero:h3]", "[hero:h4]", "[faq:f1]", "[faq:f2]", "[faq:f3]"]).match(/^\[\w+:\w+\] /gm) ?? []).length, 6, "at most six layouts per page");
});

test("showcase and brand-tone layouts are handed over too", () => {
  assert.deepEqual(layoutIds(["[hero:hx2] hero", "[events:ex1] week", "[welcome:w2t] welcome", "[hero:h1d] dark"]), [{ type: "hero", id: "hx2" }, { type: "events", id: "ex1" }, { type: "welcome", id: "w2t" }, { type: "hero", id: "h1d" }]);
});

test("a layout token in front of a section line does not hide what the section is", () => {
  const k = sectionKeys(["[hero:h3] hero: full-bleed photograph", "[faq:f1] before you come: four first-visit questions", "[cta:c2] closing band: Come this Sunday"]);
  for (const x of ["hero", "faq", "cta"]) assert.ok(k.includes(x as never), `${x} missing from ${k}`);
});
