import { test } from "node:test";
import assert from "node:assert/strict";
import type { DraftFile } from "../src/db/schema";
import { kitForCopy } from "../src/lib/clonekit";

const page = `<!doctype html><html><head><link rel="stylesheet" href="css/site.css"></head><body>
<div data-framer-name="Navbar"><div><img src="images/logo.png" alt="Logo"></div><h2>Nav title</h2></div>
<section><h2>Our dishes</h2><div class="g"><div data-framer-name="Card">A</div><div data-framer-name="Card">B</div><div data-framer-name="Card">C</div></div>
<div data-framer-background-image-wrapper="true"><img src="images/big.jpg" alt="Grill" sizes="(min-width: 1200px) 600px, 100vw"></div>
<div style="opacity:0.001;transform:translateY(20px)"><h2>Handled by the copy script</h2></div>
<a data-framer-name="Button" href="book.html">Book a table</a></section></body></html>`;

test("a copied site gets the kit's motion, never on what the copy script animates or inside the menu", () => {
  const r = kitForCopy([{ path: "index.html", content: page }, { path: "css/site.css", content: "body{background:#111}.b{background:#c2410c}.c{color:#c2410c}" }] as DraftFile[]);
  const html = r.files.find((f) => f.path === "index.html")!.content;
  assert.match(html, /<h2 data-reveal="rise">Our dishes/);
  assert.match(html, /<div class="g" data-stagger="rise">/);
  assert.match(html, /data-framer-background-image-wrapper="true" data-mask="up"/);
  assert.match(html, /data-framer-name="Button" href="book.html" data-magnetic>/);
  assert.match(html, /<body>\n<div data-progress aria-hidden="true"><\/div>/);
  assert.ok(!/<h2 data-reveal="rise">Nav title/.test(html) && !/Logo" data-mask|data-mask[^>]*logo/.test(html), "nothing in the menu");
  assert.ok(!/<h2 data-reveal="rise">Handled/.test(html), "the copy script's own entrance is left alone");
  assert.ok(r.files.some((f) => f.path === "js/kit.js") && /kit\.js/.test(html));
  assert.match(r.files.find((f) => f.path === "css/kit.css")!.content, /--accent:#c2410c/);
});
