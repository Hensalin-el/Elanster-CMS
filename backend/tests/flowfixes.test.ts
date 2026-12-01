import { test } from "node:test";
import assert from "node:assert/strict";
import { contentFrom, questionsIn, quotesIn } from "../src/lib/slotcheck";
import { parseQueueAnswer } from "../src/lib/agent";
import { brandCheck } from "../src/lib/brand";
import { probeSite } from "../src/lib/sitecheck";
import { briefSchema, buildDesign } from "../src/lib/aibrief";
import { forKind } from "../src/lib/universal";
import { MASTER_SYSTEM } from "../src/lib/masterprompt";

/* Fixes found by building two test sites end to end (a text brief and a reference build) with the AI answered in queue mode. */

test("quotes and answered questions in the client's own words are content (they used to be reported as missing)", () => {
  const text = `Customer stories\n"LEO changed who we target. The pipeline we build now is far better." Barath, Founder\nWe don't have it, and the team's own network helps.\n# Three steps from "who should we talk to?" to calls\nDo we need a sales team? No. We can run it for you.\nHow fast will we see results?\nMost teams start a trial within two days.`;
  assert.deepEqual(quotesIn(text), ["LEO changed who we target. The pipeline we build now is far better."], "apostrophes are not quote marks");
  assert.deepEqual(questionsIn(text), ["Do we need a sales team?", "How fast will we see results?"], "a quoted question in a heading is not an FAQ");
  const c = contentFrom({ about: "A B2B company", notes: "Jing: 'We went from scattered data across tools to one source of truth.'" }, text);
  assert.equal(c.proof.length, 2); assert.equal(c.faq.length, 2);
});

test("an audience heading such as 'Series A-C' is not a sermon series", () => {
  const index = `# PRODUCT INDEX — X\n\n## 1. Identity\n- Name: X\n\n## 10. Extra content you have\n### Growth stage - Series A-C\nGrowth is slowing.\n`;
  assert.equal(contentFrom({ about: "A company that does things" }, index).talks.length, 0);
});

test("queue answers: tool calls after a file still run, and an END FILE line is never written into the file", () => {
  const r = parseQueueAnswer(`=== FILE: css/style.css ===\nbody{}\n=== END FILE ===\n{"calls":[{"name":"run_checks","args":{}}]}\n`);
  assert.deepEqual(r.calls.map((c) => c.name), ["write_file", "run_checks"]);
  assert.equal(r.calls[0].args.content, "body{}");
  const before = parseQueueAnswer(`{"calls":[{"name":"list_files","args":{}}]}\n=== FILE: a.css ===\np{}`);
  assert.deepEqual(before.calls.map((c) => c.name), ["write_file", "list_files"], "files first, then the calls");
});

test("the brand colour named as the accent variable is the accent, however often a pale text tint is written out", () => {
  const css = `:root{--brand:#615DF5}.a{color:#CFCDF0}.b{color:#CFCDF0}.c{color:#CFCDF0}.d{color:#CFCDF0}`;
  assert.equal(brandCheck([{ path: "css/style.css", content: css }, { path: "index.html", content: "<p>x</p>" }], "#615DF5").status, "ok");
});

test("a max-width is not a fixed width that pushes a phone page sideways; a fixed width still is", () => {
  const page = (style: string) => `<!doctype html><html><head><meta name="viewport" content="width=device-width"></head><body><div style="${style}">x</div></body></html>`;
  const fixed = (style: string) => probeSite([{ path: "index.html", content: page(style) }]).find((c) => c.id === "fixed")!.status;
  assert.equal(fixed("max-width:860px"), "ok"); assert.equal(fixed("width:860px"), "warn"); assert.equal(fixed("min-width:900px"), "warn");
});

test("a software company's home plan has no gallery, no visit-us block and no map; a site without an address has no map", () => {
  const b = briefSchema.parse({ name: "DataviCloud", kind: "Startup", about: "Builds qualified pipeline for lean B2B teams.", pages: ["Home", "Contact"] });
  const d = buildDesign(b); const home = d.pages[0].sections, contact = d.pages[1].sections;
  assert.ok(home.length >= 10 && home.includes("how-it-works") && !home.some((s) => /gallery|visit|map/.test(s)));
  assert.ok(!contact.includes("map-link"));
  const shop = buildDesign(briefSchema.parse({ name: "Bakery", kind: "Restaurant", about: "A family bakery in town.", address: "1 High St", pages: ["Home"] }));
  assert.ok(shop.pages[0].sections.includes("visit-and-contact"), "a place with an address keeps its visit block");
});

test("the text-brief build's instructions speak of this client, not of a church", () => {
  assert.ok(/one specific church's website/.test(MASTER_SYSTEM));
  assert.ok(!/one specific church's website/.test(forKind(MASTER_SYSTEM, "Startup")));
});

test("the reference's own background animation is kept: the fix pass never removes gradients and glow a canvas or gradient reference uses", async () => {
  const { refKeeps } = await import("../src/lib/freshbuild");
  assert.ok(refKeeps("CANVASES: 1 drawn surfaces (750x900)")?.test("slop-gradients"));
  assert.ok(refKeeps("a soft gradient behind the hero")?.test("slop-glow"));
  assert.equal(refKeeps("Fonts: Inter. Colours: #000000"), undefined, "a flat reference keeps the normal checks");
});

test("no reading-progress bar at the top by default", async () => {
  const { BRIEF_KIT } = await import("../src/lib/motionkit");
  assert.ok(!BRIEF_KIT.includes("progress"));
});

test("a preloader seen on the reference becomes a fact for the planner; a layer that never leaves is not one", async () => {
  const { preloadFact } = await import("../src/lib/refscan");
  const shows = { bg: "rgb(13, 12, 29)", text: true, number: true, bar: false };
  assert.match(preloadFact({ from: 0, to: 700, gone: 900, shows }), /PRELOADER observed.*#0d0c1d.*0\.9 s.*"preloader".*count style/);
  assert.equal(preloadFact({ from: 0, to: 4000, shows }), "", "never went away: a background, not a preloader");
  assert.equal(preloadFact(null), "");
});

test("the kit's preloader is shipped only when a page uses it, lifts by CSS alone, and stays away for reduced motion", async () => {
  const { buildKit, pickKit, pruneKit } = await import("../src/lib/motionkit");
  const kit = buildKit(pickKit(["preloader", "reveal"]));
  const css = kit.files.find((f) => f.path === "css/kit.css")!.content;
  assert.match(css, /\[data-preloader\]\{[^}]*animation:kpl-fade [^}]*2s forwards/, "it leaves after two seconds even without JavaScript");
  assert.match(css, /prefers-reduced-motion:reduce\)\{\[data-preloader\]\{display:none/);
  const page = (body: string) => ({ path: "index.html", content: `<html><head><link rel="stylesheet" href="css/kit.css"></head><body>${body}<script src="js/kit.js"></script></body></html>` });
  assert.ok(pruneKit([page(`<div data-reveal>x</div>`), ...kit.files]).removed.includes("preloader"));
  assert.ok(!pruneKit([page(`<div data-preloader="fade"></div><div data-reveal>x</div>`), ...kit.files]).removed.includes("preloader"));
});

test("an element dragged among its neighbours moves as it is; a stale path is refused", async () => {
  const { moveElement } = await import("../src/lib/elementremove");
  const page = `<!doctype html><html><head></head><body><div class="row"><a class="a">A</a><a class="b">B</a><img src="x.png" alt="x"><a class="c">C</a></div></body></html>`;
  const files = [{ path: "index.html", content: page }];
  const order = (r: { ok: boolean; files?: { content: string }[] }) => [...(r as { files: { content: string }[] }).files[0].content.matchAll(/class="(\w)"|<img/g)].map((m) => m[1] ?? "img").join("");
  assert.equal(order(moveElement(files, "index.html", [0, 0], ["div", "a"], 3)), "bimgca", "A moved down to the end");
  assert.equal(order(moveElement(files, "index.html", [0, 3], ["div", "a"], 0)), "cabimg", "C moved up to the start");
  assert.equal(order(moveElement(files, "index.html", [0, 2], ["div", "img"], 0)), "imgabc", "a picture moves too");
  assert.equal(moveElement(files, "index.html", [0, 1], ["div", "img"], 0).ok, false, "the tag no longer matches: refused");
});
