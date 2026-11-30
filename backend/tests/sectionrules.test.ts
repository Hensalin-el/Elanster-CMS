import { test } from "node:test";
import assert from "node:assert/strict";
import { sectionKeys, sectionRulesText, SECTION_KEYS } from "../src/lib/sectionrules";

test("a page plan's section names pick the right cards; the navbar and the footer are always there", () => {
  assert.deepEqual(sectionKeys([]), ["navbar", "footer"]);
  const k = sectionKeys(["hero", "trust-strip", "services-overview", "about-teaser", "testimonials", "cta"]);
  for (const x of ["navbar", "hero", "features", "proof", "cta", "footer"]) assert.ok(k.includes(x as never), `${x} missing from ${k}`);
  assert.equal(k[0], "navbar"); assert.equal(k[k.length - 1], "footer");
  assert.deepEqual(sectionKeys(["page-header", "pricing-table", "faq", "cta"]).filter((x) => x !== "navbar" && x !== "footer"), ["header", "pricing", "faq", "cta"]);
  assert.ok(sectionKeys(["contact-details", "contact-form-mailto", "map-link"]).includes("contact"));
});

test("a plan's long section descriptions are matched by their role, not by words in the content", () => {
  const k = sectionKeys([
    "hero: full-bleed photograph, the church name as the h1, buttons Plan your visit and See what is on",
    "plan your visit: three ruled facts: when, where (linked to a map search), and the phone and email",
    "what we do each week: three white photo cards with weekday tags",
    "closing band: a blue band that says Come this Sunday, with a Get in touch button",
    "page header: the h1 Get in touch and one line",
    "before you come: four first-visit questions in details elements",
    "find us: the phone as a tel link, the email as a mailto link",
    "send a message: a mailto form with labelled fields",
  ]);
  for (const x of ["hero", "features", "cta", "header", "faq", "contact"]) assert.ok(k.includes(x as never), `${x} missing from ${k}`);
  assert.ok(!k.includes("pricing"), '"Plan your visit" is not a pricing section');
  assert.ok(!k.includes("gallery"), "the word photo inside a description does not make a gallery");
  assert.ok(sectionKeys(["pricing: three tiers"]).includes("pricing") && sectionKeys(["our plans"]).includes("pricing"));
});

test("ordinary words do not trigger a card by accident", () => {
  const k = sectionKeys(["platform", "task list", "framework", "network", "information", "content", "story", "values"]);
  assert.deepEqual(k, ["navbar", "footer"]);
});

test("the rule text is short enough to add to every page and every card ends with how to beat the reference", () => {
  const all = sectionRulesText(["hero", "page-header", "process", "services", "testimonials", "pricing", "faq", "cta", "contact", "gallery", "team"]);
  const one = sectionRulesText(["hero", "faq"]);
  assert.ok(one.length < 4500, `a typical page adds ${one.length} characters`);
  assert.ok(all.length < 14000, `all cards add ${all.length} characters`);
  assert.match(one, /^SECTION RULES/);
  for (const name of ["NAVBAR", "HERO", "FAQ", "FOOTER"]) assert.match(one, new RegExp(name));
  assert.ok(!/PRICING/.test(one));
  assert.equal((all.match(/Beat the reference:/g) ?? []).length, SECTION_KEYS.length);
});
