import { test } from "node:test";
import assert from "node:assert/strict";
import { fileOfPage, matchRefLink, pagePlanText, planPages, readRefNav } from "../src/lib/pageplan";
import { buildDesign, briefSchema } from "../src/lib/aibrief";

const nav = [{ label: "Product", path: "/product" }, { label: "Case study", path: "/case-study" }, { label: "Pricing", path: "/pricing" }, { label: "Company", path: "/company" }, { label: "Book a demo", path: "/demo" }];
const brief = briefSchema.parse({ name: "Calmwater", kind: "physiotherapy clinic", about: "A small clinic in Kochi for back and neck pain.", pages: ["Home", "About", "Services", "Pricing", "Blog", "Contact"] });

test("each client page finds the reference page that plays its part, by the reference's own words", () => {
  assert.equal(matchRefLink("About", nav)?.path, "/company", "Company is the reference's About");
  assert.equal(matchRefLink("Services", nav)?.path, "/product", "Product is the reference's Services");
  assert.equal(matchRefLink("Pricing", nav)?.path, "/pricing");
  assert.equal(matchRefLink("Contact", nav)?.path, "/demo");
  assert.equal(matchRefLink("Gallery", nav)?.path, "/case-study");
  assert.equal(matchRefLink("Blog", nav), null, "no news page in this menu: no partner");
  assert.equal(matchRefLink("Home", nav), null);
  assert.equal(matchRefLink("About", []), null);
});

test("the plan gives every page a purpose, its sections and at most one reference partner each", () => {
  const plan = planPages(buildDesign(brief), nav);
  assert.deepEqual(plan.pages.map((p) => p.file), ["index.html", "about.html", "services.html", "pricing.html", "blog.html", "contact.html"]);
  assert.ok(plan.pages.every((p) => p.purpose.length > 10 && p.sections.length));
  const partners = plan.pages.map((p) => p.refPath).filter(Boolean) as string[];
  assert.equal(new Set(partners).size, partners.length, "a reference page is the partner of one page only");
  assert.equal(plan.pages.find((p) => p.file === "about.html")?.refPath, "/company");
  assert.equal(plan.pages.find((p) => p.file === "blog.html")?.refPath, undefined);
});

test("the prompt text names the pages in menu order, what is shared, and what each page needs of its own", () => {
  const plan = planPages(buildDesign(brief), nav);
  const t = pagePlanText(plan, { withReference: true });
  assert.match(t, /1\. Home → index\.html/); assert.match(t, /3\. Services → services\.html/);
  assert.match(t, /Reference partner: \/product \(the reference's "Product" page\)/);
  assert.match(t, /Reference partner: none/);
  assert.match(t, /SHARED ON EVERY PAGE[\s\S]*same menu links in the same order/);
  assert.match(t, /unique, 15 to 70 characters/); assert.match(t, /unique, 50 to 170 characters/);
  assert.ok(!/Reference partner/.test(pagePlanText(plan)), "without the reference (the free prompt preview) no partner is named");
  const one = planPages(buildDesign(briefSchema.parse({ name: "X Co", kind: "shop", about: "A shop that sells tea in Leeds.", pages: ["Home"] })));
  assert.doesNotMatch(pagePlanText(one), /SHARED ON EVERY PAGE/, "a one-page site keeps the plain list");
});

test("a page is found by name or by file name", () => {
  const plan = planPages(buildDesign(brief), nav);
  assert.equal(fileOfPage(plan, "About"), "about.html"); assert.equal(fileOfPage(plan, "services.html"), "services.html"); assert.equal(fileOfPage(plan, "nope"), "");
});

test("an unreachable reference gives no menu instead of an error", async () => {
  assert.deepEqual(await readRefNav("http://127.0.0.1:9/"), []);
});

test("the build budget grows with the pages and stays capped", async () => {
  const { budgetFor } = await import("../src/lib/pageplan");
  assert.deepEqual(budgetFor(1, { steps: 60, minutes: 40 }), { steps: 60, minutes: 40, nudges: 6 }, "a one-page site keeps the old budget");
  const five = budgetFor(5, { steps: 60, minutes: 40 });
  assert.ok(five.steps > 60 && five.minutes > 40 && five.nudges > 6);
  const eleven = budgetFor(11, { steps: 60, minutes: 40 });
  assert.ok(eleven.steps <= 160 && eleven.minutes <= 150 && eleven.nudges <= 20, "capped");
});

test("the reference partners are listed with their blueprint, and pages without one say so", async () => {
  const { refPagesText } = await import("../src/lib/pageplan");
  const plan = planPages(buildDesign(brief), nav);
  const t = refPagesText(plan, new Map([["about.html", "S1 heading Our story\nS2 team grid"]]));
  assert.match(t, /about\.html ← the reference's "Company" page \(\/company\)[\s\S]*S2 team grid/);
  assert.match(t, /services\.html: the reference's "Product" page \(\/product\) could not be read/);
  assert.match(t, /blog\.html: no partner in the reference/);
  assert.equal(refPagesText(planPages(buildDesign(briefSchema.parse({ name: "X Co", kind: "shop", about: "A shop that sells tea in Leeds.", pages: ["Home"] }))), new Map()), "");
});
