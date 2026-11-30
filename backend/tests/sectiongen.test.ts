import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanSection, siteVocabulary } from "../src/lib/sectiongen";

test("a generated section is cut to one safe section", () => {
  const raw = "Here you go:\n```html\n<section class=\"a\" onclick=\"x()\"><h1>Hi</h1><script>alert(1)</script><a href=\"javascript:alert(1)\">go</a></section>\n<p>extra</p>\n```";
  const h = cleanSection(raw);
  assert.ok(h.startsWith("<section") && h.endsWith("</section>"));
  assert.ok(!/<script|onclick|javascript:|<h1/i.test(h), h);
  assert.match(h, /<h2>Hi<\/h2>/);
  assert.equal(cleanSection("no markup here"), "");
});

test("the site's own class names and colour variables are found for the AI", () => {
  const v = siteVocabulary([{ path: "css/style.css", content: ":root{--brand:#123456;--gap:8px}.card{color:red}.hero-title{x:y}" }] as never);
  assert.ok(v.classes.includes("card") && v.classes.includes("hero-title"));
  assert.ok(v.vars.includes("--brand"));
});
